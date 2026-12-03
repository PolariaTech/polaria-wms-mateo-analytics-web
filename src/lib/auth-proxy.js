const HOSTS_LOCALES = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

export const PROXY_AUTH_LOCAL = '/api/polaria';

function hostSinPuerto(host) {
  const valor = String(host || '').trim().toLowerCase();
  if (!valor) return '';
  if (valor.startsWith('[')) {
    const cierre = valor.indexOf(']');
    return cierre === -1 ? valor : valor.slice(0, cierre + 1);
  }
  return valor.split(':')[0];
}

export function authBaseForHost(host, apiOrigin) {
  if (HOSTS_LOCALES.has(hostSinPuerto(host))) return PROXY_AUTH_LOCAL;
  return apiOrigin;
}

export function rewritesDeDesarrollo(nodeEnv, apiOrigin) {
  if (nodeEnv !== 'development') return [];
  return [
    {
      source: `${PROXY_AUTH_LOCAL}/:path*`,
      destination: `${apiOrigin}/:path*`,
    },
  ];
}
