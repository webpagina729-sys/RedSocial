// Entrada del Worker. El catálogo va incluido acá para que nunca quede
// en la carpeta pública: contiene precios mayoristas.
import red from './redsocial_worker.js';
import catalogo from './catalogo.json';

export default { fetch: (req, env, ctx) => red.fetch(req, env, ctx, catalogo) };
