// Lee los productos que vienen escritos dentro de tienda.html, SIN ejecutar
// nada de ese archivo. Es el mismo método de herramientas/importar-catalogo.html:
// lo usa el servidor para tener siempre el catálogo base al día.
// El costo (precioCosto) NO se copia nunca.
const LISTAS = { PERFUMES_DATA: 'perfumes', CALZADOS_DATA: 'calzados', MAQUILLAJE_DATA: 'belleza_maquillaje', BAZAR_DATA: 'bazar_bazar', MELAMINA_DATA: 'bazar_melamina', JUGUETES_DATA: 'jugueteria_juguetes', PELUCHES_DATA: 'jugueteria_peluches', LIBRERIA_DATA: 'libreria', LENCERIA_DATA: 'lenceria', INDUMENTARIA_DATA: 'indumentaria', SUPLEMENTOS_DATA: 'suplementos', ELECTRONICOS_DATA: 'electronicos' };
// Perfumes y calzados guardan solo el nombre de la imagen, relativo a la tienda.
const BASE_IMAGENES = 'https://tutiendapropia.revendeways.shop/';

// Lee una lista escrita en JavaScript SIN ejecutarla.
function leerLista(t, i, constantes) {
  const error = m => { throw new Error(m + ' (cerca de: ' + t.slice(Math.max(0, i - 30), i + 40).replace(/\s+/g, ' ') + ')'); };
  const blanco = () => { for (;;) { const m = /^(\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/)/.exec(t.slice(i, i + 3000)); if (!m) return; i += m[0].length; } };
  const texto = () => {
    const c = t[i++]; let r = '';
    while (i < t.length && t[i] !== c) {
      if (t[i] === '\\') { const e = t[i + 1]; i += 2; if (e === 'u') { r += String.fromCharCode(parseInt(t.substr(i, 4), 16)); i += 4; } else r += ({ n: '\n', t: '\t', r: '\r' })[e] ?? e; } else r += t[i++];
    }
    i++; return r;
  };
  const clave = () => { const m = /^[\w$]+/.exec(t.slice(i, i + 80)) || error('Producto mal formado'); i += m[0].length; return m[0]; };
  const simple = () => {
    blanco(); const c = t[i];
    if (c === '"' || c === "'" || c === '`') return texto();
    if (c === '[') { i++; const l = []; for (;;) { blanco(); if (t[i] === ']') { i++; return l; } l.push(valor()); blanco(); if (t[i] === ',') i++; else if (t[i] !== ']') error('Lista mal formada'); } }
    if (c === '{') { i++; const o = {}; for (;;) { blanco(); if (t[i] === '}') { i++; return o; } const k = /["']/.test(t[i]) ? texto() : clave(); blanco(); if (t[i] !== ':') error('Producto mal formado'); i++; o[k] = valor(); blanco(); if (t[i] === ',') i++; else if (t[i] !== '}') error('Producto mal formado'); } }
    const n = /^-?\d+(\.\d+)?/.exec(t.slice(i, i + 40)); if (n) { i += n[0].length; return Number(n[0]); }
    const p = /^[A-Za-z_$][\w$]*/.exec(t.slice(i, i + 80)); if (!p) error('No se entiende este valor');
    i += p[0].length; if (p[0] === 'null' || p[0] === 'undefined') return null; if (p[0] === 'true' || p[0] === 'false') return p[0] === 'true';
    if (!(p[0] in constantes)) error('No encontré la constante ' + p[0]); return constantes[p[0]];
  };
  const valor = () => { let v = simple(); for (;;) { blanco(); if (t[i] !== '+') return v; i++; v += simple(); } };
  return valor();
}
function importar(t) {
  const constantes = {}; for (const m of t.matchAll(/(?:const|let|var)\s+(\w+_REPO_BASE)\s*=\s*(["'`])(.*?)\2/g)) constantes[m[1]] = m[3];
  const url = u => (!u ? '' : /^https:\/\//.test(u) ? u : BASE_IMAGENES + String(u).replace(/^\.?\//, ''));
  const r = {}, avisos = [];
  for (const [lista, cat] of Object.entries(LISTAS)) {
    const m = new RegExp('(?:const|let|var)\\s+' + lista + '\\s*=\\s*(?=\\[)').exec(t);
    if (!m) { avisos.push('No encontré la lista ' + lista); r[cat] = []; continue; }
    const vistos = new Set();
    r[cat] = leerLista(t, m.index + m[0].length, constantes).filter(Boolean).filter(p => {
      if (!p.nombre || !(p.precio > 0)) { avisos.push(`${cat}: el producto ${p.id} no tiene nombre o precio y quedó afuera`); return false; }
      if (vistos.has(p.id)) { avisos.push(`${cat}: el número ${p.id} está repetido; queda el primero`); return false; }
      vistos.add(p.id); return true;
    // Solo lo necesario para vender. El costo (precioCosto) NO se copia nunca.
    }).map(p => Object.fromEntries(Object.entries({ id: p.id, nombre: p.nombre, imagen: url(p.imagen), imagenes: (p.imagenes || []).filter(Boolean).map(url), precio: p.precio, caracteristicas: [].concat(p.caracteristicas || []), info: p.info, momento: p.momento, talle: p.talle, talles: p.talles, colores: p.colores, variantes: p.variantes, subcategoria: p.subcategoria }).filter(([, v]) => v != null && v !== '' && !(Array.isArray(v) && !v.length))));
  }
  return { catalogo: r, avisos };
}

export { importar as importarCatalogo, LISTAS };
