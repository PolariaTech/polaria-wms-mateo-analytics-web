import { rewritesDeDesarrollo } from './src/lib/auth-proxy.js';

const API_AWS = 'https://api.polaria.tech';

function origenDeApi() {
  const valor = String(process.env.NEXT_PUBLIC_API_BASE_URL || '').trim();
  if (!valor || valor === '/') return API_AWS;

  try {
    const url = new URL(valor);
    if (!url.protocol.startsWith('http')) return API_AWS;
    return url.origin;
  } catch {
    return API_AWS;
  }
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return rewritesDeDesarrollo(process.env.NODE_ENV, origenDeApi());
  },
};

export default nextConfig;
