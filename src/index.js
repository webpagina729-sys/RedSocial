import red from './redsocial_worker.js';
import catalogo from './catalogo.json';

export default { fetch: (req, env, ctx) => red.fetch(req, env, ctx, catalogo) };
