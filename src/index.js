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

const RUTAS_PUBLICADOR = new Set(['/publicador.js', '/api/publicador.js']);

export default {
  fetch: (req, env, ctx) => (RUTAS_PUBLICADOR.has(new URL(req.url).pathname) ? servirPublicador(req) : red.fetch(req, env, ctx, catalogo)),
  scheduled: (evento, env, ctx) => red.scheduled(evento, env, ctx, catalogo),
};
