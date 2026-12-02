import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import { GET } from './route.js'

const urlOriginal = process.env.NEXT_PUBLIC_SUPABASE_URL
const claveOriginal = process.env.SUPABASE_SERVICE_ROLE_KEY
const fetchOriginal = globalThis.fetch

function solicitud({ sesion } = {}) {
  return {
    headers: {
      get(nombre) {
        if (String(nombre).toLowerCase() === 'authorization' && sesion) return `Bearer ${sesion}`
        return null
      },
    },
  }
}

describe('GET conversaciones', () => {
  before(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co'
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'placeholder-service-role'
    globalThis.fetch = async () => new Response(JSON.stringify({
      user: { idUsuario: 'usr-1', username: 'mateo', nombre: 'Mateo' },
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  })

  after(() => {
    if (urlOriginal === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL
    else process.env.NEXT_PUBLIC_SUPABASE_URL = urlOriginal
    if (claveOriginal === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY
    else process.env.SUPABASE_SERVICE_ROLE_KEY = claveOriginal
    globalThis.fetch = fetchOriginal
  })

  it('responde 503 si Supabase no está configurado', async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL
    delete process.env.SUPABASE_SERVICE_ROLE_KEY

    const respuesta = await GET(solicitud())
    const cuerpo = await respuesta.json()

    assert.equal(respuesta.status, 503)
    assert.equal(cuerpo.error, 'Supabase no está configurado.')

    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co'
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'placeholder-service-role'
  })

  it('responde 401 sin token', async () => {
    const respuesta = await GET(solicitud())
    assert.equal(respuesta.status, 401)
  })
})
