import red from './redsocial_worker.js';
import catalogo from './catalogo.json';
import publicador from './publicador_embebido.js';

const CABECERAS_PUBLICADOR = {
  'Content-Type': 'application/javascript; charset=utf-8',
  'Cache-Control': 'public, max-age=300',
  'X-Content-Type-Options': 'nosniff',
  'Cross-Origin-Resource-Policy': 'cross-origin',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

export function servirPublicador(req) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Método no permitido', { status: 405, headers: { Allow: 'GET, HEAD' } });
  return new Response(req.method === 'HEAD' ? null : publicador, { headers: CABECERAS_PUBLICADOR });
}

export default {
  fetch: (req, env, ctx) => (new URL(req.url).pathname === '/publicador.js' ? servirPublicador(req) : red.fetch(req, env, ctx, catalogo)),
};
