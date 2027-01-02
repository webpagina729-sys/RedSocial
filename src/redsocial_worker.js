import { importarCatalogo } from './catalogo_tienda.js';
import { enviarPush, endpointValido } from './webpush.js';

const MIN = 60 * 1000;
const DIA = 24 * 60 * MIN;
const ZONA = 'America/Argentina/Buenos_Aires';

const ORIGENES_REVENDEWAYS = [
  'https://tutiendapropia.revendeways.shop',
  'https://revendeways.shop',
  'https://mitienda.revendeways.shop',
  'https://servi.revendeways.shop',
  'https://gestion.revendeways.shop',
  'https://wayshop.revendeways.shop',
];

const CATEGORIAS = {
  perfumes: 'Perfumería',
  calzados: 'Calzados',
  belleza: 'Belleza',
  belleza_maquillaje: 'Maquillaje',
  belleza_perfume: 'Perfumes',
  bazar: 'Bazar',
  bazar_bazar: 'Bazar',
  bazar_melamina: 'Vajilla de melamina',
  jugueteria: 'Juguetería',
  jugueteria_juguetes: 'Juguetes',
  jugueteria_peluches: 'Peluches',
  libreria: 'Librería',
  lenceria: 'Lencería',
  indumentaria: 'Indumentaria',
  suplementos: 'Suplementos',
  electronicos: 'Electrónicos',
  multishop: 'Multishop',
};
const CATS_DE_TIENDA = {
  belleza: ['belleza_maquillaje', 'belleza_perfume'],
  bazar: ['bazar_bazar', 'bazar_melamina'],
  jugueteria: ['jugueteria_juguetes', 'jugueteria_peluches'],
  multishop: ['belleza_maquillaje', 'perfumes', 'bazar_bazar', 'bazar_melamina',
    'jugueteria_juguetes', 'jugueteria_peluches', 'libreria', 'electronicos'],
};
const TALLES_INDUMENTARIA = { hombre: ['S', 'M', 'L', 'XL'], mujer: ['XS', 'S', 'M', 'L'] };

const catsDeTienda = t => CATS_DE_TIENDA[t] || [t];
const PAGINA_COMBO_RW = { calzados: 'index.html', perfumes: 'index.html', belleza: 'index.html', belleza_maquillaje: 'index.html', belleza_perfume: 'index.html',
  bazar: 'mas-categorias.html', bazar_bazar: 'mas-categorias.html', bazar_melamina: 'mas-categorias.html', jugueteria: 'mas-categorias.html',
  jugueteria_juguetes: 'mas-categorias.html', jugueteria_peluches: 'mas-categorias.html', libreria: 'mas-categorias.html', electronicos: 'mas-categorias.html',
  multishop: 'mas-categorias.html', lenceria: 'lenceria.html', indumentaria: 'indumentaria.html', suplementos: 'suplementos.html' };
function enlaceActualizarCombo(id, cat, productos) {
  const c = String(cat || '');
  let pagina = PAGINA_COMBO_RW[c] || 'index.html';
  if (c === 'multishop') pagina = (productos || []).some(x => /^[a-z]+:\d+$/.test(String(x && x.id))) ? 'index.html' : 'mas-categorias.html';
  return 'https://revendeways.shop/' + pagina + '?rwCombo=' + encodeURIComponent(String(id || '')) + '&rwCat=' + encodeURIComponent(c);
}
const PREFIJOS_MULTISHOP = { belleza: ['belleza_maquillaje', 'belleza_perfume'], perfumes: ['perfumes'], bazar: ['bazar_bazar', 'bazar_melamina'],
  jugueteria: ['jugueteria_juguetes', 'jugueteria_peluches'], libreria: ['libreria'], electronicos: ['electronicos'] };
const idNumero = id => Number(String(id == null ? '' : id).split(':').pop());
const fotoGuardada = f => { const s = String(f || '').trim(); if (/^https:\/\/[^\s"'<>]+$/i.test(s)) return s; if (/^[\w./-]+\.(png|jpe?g|webp|gif)$/i.test(s) && !s.includes('..')) return 'https://revendeways.shop/' + s.replace(/^\/+/, ''); return ''; };
const listaDeCat = c => (c === 'belleza_perfume' ? 'perfumes' : c);
let nombresVivos = {};
const nombreCat = c => nombresVivos[c] || CATEGORIAS[c] || String(c || '').replace(/[_-]+/g, ' ');
function catalogoReal(k) {
  if (k.startsWith('belleza')) return 'belleza';
  if (k.startsWith('bazar')) return 'bazar';
  if (k.startsWith('jugueteria')) return 'jugueteria';
  if (k === 'electronicos') return 'multishop';
  return k;
}

const SINONIMOS = {
  perfumes: 'perfume perfumes fragancia fragancias colonia aroma arabe body splash locion eau',
  calzados: 'zapatilla zapatillas zapas zapa calzado calzados tenis botines sneakers dunk samba championes',
  belleza_maquillaje: 'maquillaje labial labiales rimel rubor base sombra sombras delineador iluminador gloss cosmetica cosmeticos corrector brillo',
  bazar_bazar: 'bazar termo taza tazas paragua cocina organizador vaso mate botella',
  bazar_melamina: 'melamina vajilla plato platos bowl bandeja ensaladera',
  jugueteria_juguetes: 'juguete juguetes muneca autito didactico pelota juego juegos rompecabezas',
  jugueteria_peluches: 'peluche peluches osito oso',
  libreria: 'libreria cuaderno lapicera lapiz lapices marcador cartuchera escolar agenda utiles',
  lenceria: 'lenceria conjunto conjuntos corpino bombacha boxer pijama ropainterior',
  indumentaria: 'remera remeras ropa indumentaria algodon camiseta',
  suplementos: 'suplemento suplementos vitamina vitaminas colageno magnesio proteina biotina omega',
  electronicos: 'electronico electronicos cable cargador auricular auriculares parlante usb',
};
const MAPA_SINONIMOS = (() => {
  const m = {};
  for (const [cat, txt] of Object.entries(SINONIMOS)) for (const p of txt.split(' ')) m[p] = cat;
  return m;
})();
const VACIAS = new Set(('de la el los las un una unos unas y o a en con sin para por que busco buscando quiero necesito '
  + 'alguien tiene tienen vende venden vendo hola gracias me mi se es del al lo le como mas muy ese esa este esta '
  + 'x c cm ml gr precio barato barata nuevo nueva talle color').split(' '));

class ErrorApi extends Error {
  constructor(status, mensaje, extra) { super(mensaje); this.status = status; this.extra = extra || {}; }
}
const falla = (status, mensaje, extra) => { throw new ErrorApi(status, mensaje, extra); };

const sinAcentos = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '');
const clave = s => sinAcentos(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const limpio = (s, max = 200) => String(s == null ? '' : s)
  .replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, max);
const num = v => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const vacio = v => v === undefined || v === null || v === '';

function azar(n = 10) {
  const abc = 'abcdefghijkmnpqrstuvwxyz23456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(n)), b => abc[b % abc.length]).join('');
}
const idReciente = (ms = Date.now()) => String(9999999999999 - ms).padStart(13, '0') + azar(6);

const DIAS_SEM = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const horaAR = (t = Date.now()) => new Date(t - 3 * 3600e3);
const diaAR = (t = Date.now()) => horaAR(t).toISOString().slice(0, 10);
const finDelDiaAR = (t = Date.now()) => { const d = horaAR(t); d.setUTCHours(23, 59, 59, 999); return d.getTime() + 3 * 3600e3; };
const minutos = x => { const [h, m] = String(x).split(':').map(Number); return h * 60 + m; };
function abiertoAhora(h, t = Date.now()) {
  if (!h || h.pendiente) return true;
  if (h.manual && num(h.manual.hasta) > t) return h.manual.estado === 'abierto';
  const f = diaAR(t);
  if (h.vacaciones && h.vacaciones.desde <= f && f <= h.vacaciones.hasta) return false;
  if (h.siempre) return true;
  const a = horaAR(t), dia = a.getUTCDay(), m = a.getUTCHours() * 60 + a.getUTCMinutes();
  if (!(h.dias || []).includes(dia)) return false;
  const fr = dia === 6 && h.sabado && h.sabado.length ? h.sabado : h.franjas || [];
  return fr.some(x => { const d = minutos(x.d), hh = minutos(x.h) || 1440; return hh > d ? m >= d && m < hh : m >= d || m < hh; });
}
const horaTexto = x => { const [h, m] = String(x).split(':'); return Number(h) + (m && m !== '00' ? ':' + m : ''); };
const franjasTexto = fr => fr.map(x => `de ${horaTexto(x.d)} a ${horaTexto(x.h)}`).join(' y ');
function diasTexto(dias) {
  const o = [1, 2, 3, 4, 5, 6, 0].filter(d => dias.includes(d));
  if (o.length === 7) return 'todos los días';
  const pos = o.map(d => (d + 6) % 7), seguidos = o.length > 2 && pos.every((p, i) => !i || p === pos[i - 1] + 1);
  if (seguidos) return `de ${DIAS_SEM[o[0]]} a ${DIAS_SEM[o[o.length - 1]]}`;
  const n = o.map(d => (d === 0 || d === 6 ? DIAS_SEM[d] + 's' : DIAS_SEM[d]));
  return 'los ' + (n.length > 1 ? n.slice(0, -1).join(', ') + ' y ' + n[n.length - 1] : n[0]);
}
function textoHorario(h) {
  if (!h || h.pendiente || h.siempre) return 'todos los días, a toda hora';
  const dias = h.dias || [], sab = dias.includes(6) && h.sabado && h.sabado.length;
  const base = sab ? dias.filter(d => d !== 6) : dias, partes = [];
  if (base.length) partes.push(`${diasTexto(base)} ${franjasTexto(h.franjas || [])}`);
  if (sab) partes.push(`los sábados ${franjasTexto(h.sabado)}`);
  return partes.join('; ');
}
function turnosDeHorario(h) {
  if (!h || h.pendiente || h.siempre) return ['siempre'];
  const t = new Set();
  for (const x of [...(h.franjas || []), ...(h.sabado || [])]) {
    const d = minutos(x.d); let hh = minutos(x.h) || 1440; if (hh <= d) hh += 1440;
    for (let m = d; m < hh; m += 30) { const k = m % 1440; t.add(k >= 360 && k < 780 ? 'manana' : k >= 780 && k < 1200 ? 'tarde' : 'noche'); }
  }
  return t.size ? [...t] : ['siempre'];
}
function tokens(texto) {
  return [...new Set(clave(texto).split(' ').filter(t => t.length > 2 && !VACIAS.has(t) && !/^\d{1,2}$/.test(t)))].slice(0, 40);
}
function distanciaTexto(a, b, tope) {
  if (Math.abs(a.length - b.length) > tope) return tope + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const fila = [i];
    for (let j = 1; j <= b.length; j++) {
      fila[j] = Math.min(prev[j] + 1, fila[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = fila;
  }
  return prev[b.length];
}
const esPlural = (a, b) => a === b + 's' || a === b + 'es' || (b.endsWith('z') && a === b.slice(0, -1) + 'ces');
const mismaPalabra = (q, w) => q === w || esPlural(q, w) || esPlural(w, q);
const puntoPalabra = (q, palabras, parcial) => palabras.some(w => mismaPalabra(q, w)) ? 2 : parcial && q.length >= 2 && palabras.some(w => w.startsWith(q)) ? 1 : 0;
function coincidenTodas(ts, palabras, parcial) {
  let pts = 0;
  for (let i = 0; i < ts.length; i++) { const x = puntoPalabra(ts[i], palabras, parcial && i === ts.length - 1); if (!x) return 0; pts += x; }
  return pts;
}
function parecidas(a, b) {
  if (a === b) return 1;
  if (a.length > 3 && b.length > 3 && (a.startsWith(b) || b.startsWith(a))) return 0.8;
  const corto = Math.min(a.length, b.length);
  if (corto < 4) return 0;
  const tope = corto >= 8 ? 2 : 1;
  return distanciaTexto(a, b, tope) <= tope ? 0.7 : 0;
}
function categoriaDePalabra(t) {
  if (MAPA_SINONIMOS[t]) return MAPA_SINONIMOS[t];
  if (t.length < 5) return null;
  for (const p of Object.keys(MAPA_SINONIMOS)) if (p.length > 4 && parecidas(t, p) >= 0.7) return MAPA_SINONIMOS[p];
  return null;
}
const punto = p => (p && p.telefonoUbic ? p.telefonoUbic : p);
function km(a, b) {
  a = punto(a); b = punto(b);
  if (!a || !b || vacio(a.lat) || vacio(b.lat)) return null;
  const r = g => g * Math.PI / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2
    + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lon - a.lon) / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.sqrt(h)));
}
const claveCiudad = (ciudad, provincia) => (ciudad ? clave(ciudad) + '|' + clave(provincia) : '');

function whatsappAR(crudo) {
  let n = String(crudo || '').replace(/\D/g, '');
  if (n.startsWith('549')) n = n.slice(3);
  else if (n.startsWith('54')) n = n.slice(2);
  n = n.replace(/^0+/, '');
  if (n.length === 12) for (const l of [2, 3, 4]) if (n.slice(l, l + 2) === '15') { n = n.slice(0, l) + n.slice(l + 2); break; }
  return n.length === 10 ? '549' + n : '';
}

function crearMemo() {
  const m = new Map();
  return {
    async usar(k, ttl, fn) {
      const v = m.get(k);
      if (v && v.vence > Date.now()) return v.valor;
      const valor = await fn();
      this.poner(k, ttl, valor);
      return valor;
    },
    tiene(k) { const v = m.get(k); return !!v && v.vence > Date.now(); },
    poner(k, ttl, valor) {
      m.set(k, { valor, vence: Date.now() + ttl });
      if (m.size > 1500) for (const kk of m.keys()) { if (m.size <= 1200) break; m.delete(kk); }
    },
    borrar(k) { m.delete(k); },
  };
}

const rangosDe = cfg => (Array.isArray(cfg && cfg.rangos) ? cfg.rangos : [])
  .map(r => ({ de: num(r.de), hasta: num(r.hasta) || Infinity, porcentaje: num(r.porcentaje) }))
  .sort((a, b) => a.hasta - b.hasta);
const tieneMargen = cfg => rangosDe(cfg).some(r => r.porcentaje > 0);
const porcentajeEn = (rangos, precio) => {
  const r = rangos.find(x => precio >= x.de && precio <= x.hasta);
  return r && r.porcentaje > 0 ? r.porcentaje : 0;
};
function configPara(usuario, tienda, cat) {
  const all = (usuario && usuario.configTiendaAll) || {};
  return tieneMargen(all[cat]) ? all[cat] : (tieneMargen(all[tienda]) ? all[tienda] : null);
}
function promoDe(usuario, tienda, cat) {
  const p = (usuario && usuario.promocionesTienda) || {};
  const promo = p[tienda] || p[cat];
  return promo && typeof promo === 'object' && promo.activo !== false && rangosDe(promo).some(r => r.porcentaje > 0) ? promo : null;
}
function regaloDe(usuario, tienda) {
  const p = (usuario && usuario.promocionesTienda) || {}, promo = p[tienda];
  const g = promo && typeof promo === 'object' && promo.activo !== false ? promo.gift : null;
  if (!g || typeof g !== 'object' || !(num(g.condicionDe) > 0)) return null;
  const desde = Math.max(0, num(g.regaloDe)), hasta = num(g.regaloHasta) > 0 ? num(g.regaloHasta) : 0;
  return { nombre: limpio(promo.nombre, 80) || 'Producto de regalo', condicionDe: num(g.condicionDe), regaloDe: desde, regaloHasta: hasta };
}
function detallePromo(usuario, tienda) {
  const promo = promoDe(usuario, tienda, tienda), regalo = regaloDe(usuario, tienda);
  if (!promo && !regalo) return null;
  return { nombre: limpio((promo && promo.nombre) || (regalo && regalo.nombre), 80) || 'Promoción',
    rangos: promo ? rangosDe(promo).filter(r => r.porcentaje > 0).slice(0, 10).map(r => ({ de: num(r.de), hasta: Number.isFinite(r.hasta) ? r.hasta : 0, porcentaje: num(r.porcentaje) })) : [],
    regalo };
}
const SLUG_TIENDA = /^[a-z0-9][a-z0-9-]{2,90}$/i;
const SUBCATEGORIAS_RW = { belleza: ['belleza_maquillaje', 'belleza_perfume'] };
const rutaYSub = t => (t === 'belleza_maquillaje' ? { cat: 'belleza', sub: 'maquillaje' } : t === 'belleza_perfume' ? { cat: 'belleza', sub: 'perfume' } : { cat: t, sub: null });
const conRangosORegalo = p => !!(p && typeof p === 'object' && (Array.isArray(p.rangos) || p.gift));
function configEnlaceRW(u, t) {
  const all = (u && u.configTiendaAll) || {}, manual = (u && u.preciosManualCat) || {}, promos = (u && u.promocionesTienda) || {};
  const cfgFull = all[t] && typeof all[t] === 'object' ? { ...all[t] } : {};
  const colores = (u && u.coloresTiendaPorCat) || {}, extra = (u && u.coloresExtraTienda) || {};
  if (colores[t]) cfgFull.colorTienda = colores[t];
  if (extra[t]) cfgFull._coloresExtra = extra[t];
  if (manual[t] && typeof manual[t] === 'object' && Object.keys(manual[t]).length) cfgFull._preciosManual = manual[t];
  const promo = conRangosORegalo(promos[t]) ? promos[t] : null;
  const subs = SUBCATEGORIAS_RW[t];
  if (subs && subs.length) {
    const cps = {}, pms = {}, prs = {};
    subs.forEach(sk => { if (all[sk]) cps[sk] = all[sk]; if (manual[sk] && Object.keys(manual[sk]).length) pms[sk] = manual[sk]; if (conRangosORegalo(promos[sk])) prs[sk] = promos[sk]; });
    if (Object.keys(cps).length) cfgFull._configPorSub = cps;
    if (Object.keys(pms).length) cfgFull._preciosManualPorSub = pms;
    if (Object.keys(prs).length) cfgFull._promoPorSub = prs;
  }
  const { cat, sub } = rutaYSub(t);
  if (sub) cfgFull._sub = sub;
  return { cat, cfg: cfgFull, promo };
}
const slugNuevo = (nombre, apellido) => {
  const n = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const a = n(apellido), b = n(nombre) || 'tienda';
  return (a ? b + '-' + a : b) + '-' + (100000 + Math.floor(Math.random() * 900000));
};
function precioManual(usuario, cat, id) {
  const m = usuario && usuario.preciosManualCat && usuario.preciosManualCat[cat];
  return m && !vacio(m[id]) ? num(m[id]) : null;
}
function mayorista(ctx, cat, prod, sel) {
  const claves = sel ? [...(sel.lineas || []), sel.variante, sel.talle, sel.color].filter(Boolean) : [];
  const mapa = prod.agregado ? (prod.preciosVariantes || {})
    : (((ctx.preciosVariantes || {})[cat] || {})[String(prod.id)] || {});
  const precios = claves.map(k => num(mapa[k])).filter(n => n > 0);
  return precios.length ? Math.max(...precios) : num(prod.precio);
}
function precioVenta(ctx, usuario, tienda, cat, prod, sel) {
  const costo = mayorista(ctx, cat, prod, sel);
  const manual = precioManual(usuario, cat, prod.id);
  if (manual !== null) return manual >= costo ? { precio: manual, antes: manual, pct: 0 } : null;
  const cfg = configPara(usuario, tienda, cat);
  const pctMargen = cfg ? porcentajeEn(rangosDe(cfg), costo) : 0;
  if (!costo || !pctMargen) return null;
  const antes = Math.round(costo * (1 + pctMargen / 100));
  const promo = promoDe(usuario, tienda, cat);
  const pct = promo ? porcentajeEn(rangosDe(promo), antes) : 0;
  const precio = pct ? Math.round(antes * (1 - pct / 100)) : antes;
  return precio >= costo ? { precio, antes, pct } : null;
}
function hayStock(ctx, usuario, cat, id) {
  const apagado = m => !!(m && m[cat] && m[cat][id] === false);
  return !apagado(ctx.stock) && !apagado(usuario && usuario.stockProductosCat);
}
function opcionesDe(ctx, cat, prod) {
  const ov = ((ctx.variantes || {})[cat] || {})[String(prod.id)] || {};
  const elegir = (campo, base) => (Array.isArray(ov[campo]) ? ov[campo] : (Array.isArray(base) ? base : []));
  const op = { molderia: null, talles: [], lineas: [], variantes: [], colores: [] };
  if (prod.agregado) {
    const lin = (prod.lineasVariantes || []).filter(l => l && l.nombre && Array.isArray(l.opciones) && l.opciones.length);
    const todas = lin.length ? lin.flatMap(l => l.opciones.map(o => l.nombre + ': ' + o)) : (prod.variantes || []);
    const activas = elegir('variantes', todas);
    if (lin.length) {
      op.lineas = lin.map(l => ({ nombre: l.nombre, opciones: l.opciones.filter(o => activas.includes(l.nombre + ': ' + o)) }))
        .filter(l => l.opciones.length);
      if (cat === 'calzados') {
        const t = op.lineas.find(l => /talle/i.test(l.nombre));
        if (t) { op.talles = t.opciones; op.lineas = op.lineas.filter(l => l !== t); }
      }
    } else if (cat === 'calzados') op.talles = activas;
    else op.variantes = activas;
    return op;
  }
  op.colores = elegir('colores', prod.colores);
  if (cat === 'indumentaria') { op.molderia = TALLES_INDUMENTARIA; return op; }
  op.talles = elegir('talle', prod.talle);
  if (!op.talles.length) op.talles = elegir('talles', prod.talles);
  op.variantes = elegir('variantes', prod.variantes);
  return op;
}
function validarSeleccion(op, cruda) {
  const s = cruda && typeof cruda === 'object' ? cruda : {};
  const r = { molderia: null, talle: null, variante: null, color: null, lineas: [] };
  if (op.molderia) {
    if (!op.molderia[s.molderia]) falla(400, 'Elegí la moldería (Hombre o Mujer) para continuar');
    r.molderia = s.molderia;
  }
  const talles = op.molderia ? op.molderia[r.molderia] : op.talles;
  if (talles.length) {
    if (!talles.includes(String(s.talle))) falla(400, 'Elegí un talle para continuar');
    r.talle = String(s.talle);
  }
  for (const l of op.lineas) {
    const v = (s.lineas || {})[l.nombre];
    if (!l.opciones.includes(v)) falla(400, 'Elegí una opción de ' + l.nombre + ' para continuar');
    r.lineas.push(l.nombre + ': ' + v);
  }
  if (r.lineas.length) r.variante = r.lineas.join(' / ');
  if (op.variantes.length) {
    if (!op.variantes.includes(s.variante)) falla(400, 'Elegí una variante para continuar');
    r.variante = s.variante;
  }
  if (op.colores.length) {
    if (!op.colores.includes(s.color)) falla(400, 'Elegí un color para continuar');
    r.color = s.color;
  }
  return r;
}

function crearApp(deps) {
  const { bd, env = {} } = deps;
  const memo = crearMemo();
  const COSTO_RETIRO = vacio(env.COSTO_RETIRO) ? 1000 : num(env.COSTO_RETIRO);
  const COSTO_DOMICILIO = vacio(env.COSTO_DOMICILIO) ? 12000 : num(env.COSTO_DOMICILIO);
  const DENUNCIAS_PARA_OCULTAR = num(env.DENUNCIAS_PARA_OCULTAR) || 5;

  const contexto = () => memo.usar('ctx', MIN, async () => {
    const [base, vivo, stock, variantes, preciosVariantes] = await Promise.all([
      memo.usar('catBase', 30 * MIN, () => deps.catalogoBase()),
      deps.catalogoVivo(),
      bd.leer('configuracionGlobal/stockGlobal'),
      bd.leer('configuracionGlobal/variantesGlobal'),
      bd.leer('configuracionGlobal/preciosVariantesGlobal'),
    ]);
    nombresVivos = vivo.nombres || {};
    const precios = {};
    for (const p of vivo.precios || []) if (p && p.name && num(p.price) > 0) precios[String(p.name).trim().toUpperCase()] = num(p.price);
    const cats = {};
    const nombres = new Set([...Object.keys(base || {}), ...Object.keys(vivo.agregados || {})]);
    for (const c of nombres) {
      const vivos = vivo.catalogos && vivo.catalogos[c] ? new Set(vivo.catalogos[c]) : null;
      const m = new Map();
      for (const p of (base || {})[c] || []) {
        const precio = precios[String(p.nombre).trim().toUpperCase()] || num(p.precio);
        m.set(Number(p.id), { ...p, precio, eliminado: vivos ? !vivos.has(p.id) : false });
      }
      for (const a of (vivo.agregados || {})[c] || []) {
        if (m.has(Number(a.id))) continue;
        m.set(Number(a.id), { ...a, agregado: true, imagenes: a.imagenes || [a.imagen],
          caracteristicas: a.caracteristicas ? [].concat(a.caracteristicas) : [], eliminado: false });
      }
      cats[c] = m;
    }
    return { cats, stock: stock || {}, variantes: variantes || {}, preciosVariantes: preciosVariantes || {}, ocultas: vivo.ocultas || [], extras: vivo.extras || [] };
  });
  const productoDe = (ctx, cat, id) => { const l = ctx.cats[listaDeCat(cat)]; return l ? l.get(Number(id)) : undefined; };
  function faltantesDeCombo(ctx, u, tienda, productos) {
    return (productos || []).filter(x => {
      const e = buscarEnTienda(ctx, tienda, x.id, x.nombre);
      return !e || !e.prod || e.prod.eliminado || !catsDeTienda(tienda).includes(e.cat) || !hayStock(ctx, u, e.cat, e.prod.id);
    }).map(x => limpio(x.nombre, 140) || 'Producto');
  }
  function buscarEnTienda(ctx, tienda, id, nombre) {
    let posible = null;
    const m = /^([a-z]+):(\d+)$/.exec(String(id == null ? '' : id));
    if (m) {
      const cats = (PREFIJOS_MULTISHOP[m[1]] || [m[1]]).filter(c => catsDeTienda(tienda).includes(c));
      for (const cat of cats) {
        const p = productoDe(ctx, cat, m[2]);
        if (!p) continue;
        if (!nombre || clave(p.nombre) === clave(nombre)) return { cat, prod: p };
        posible = posible || { cat, prod: p };
      }
      return posible;
    }
    for (const cat of catsDeTienda(tienda)) {
      const p = productoDe(ctx, cat, id);
      if (!p) continue;
      if (!nombre || clave(p.nombre) === clave(nombre)) return { cat, prod: p };
      posible = posible || { cat, prod: p };
    }
    return posible;
  }

  const usuarioRW = uid => memo.usar('u:' + uid, 20 * 1000, () => bd.leer('usuarios/' + uid));
  const esVendedor = u => !!(u && u.codigoVendedor);
  async function datosClienteRed(uid) {
    let ruta = 'usuarioswayshop/' + uid, c = await bd.leer(ruta);
    if (!c) { const rutaVieja = 'clientesRed/' + uid, cViejo = await bd.leer(rutaVieja); if (cViejo) { c = cViejo; ruta = rutaVieja; } }
    return { c, ruta };
  }
  const inhabilitadas = async uid => (await memo.usar('bajas', MIN, async () => {
    const g = {};
    for (const x of await bd.consultar('tiendasInhabilitadas', { limite: 1000 })) (g[x.datos.uid] = g[x.datos.uid] || new Set()).add(x.datos.categoria);
    return g;
  }))[uid] || new Set();
  async function precargar(uids, perfiles = []) {
    const faltan = [...new Set(uids)].filter(u => u && !memo.tiene('u:' + u)).map(u => ['usuarios/' + u, 'u:' + u])
      .concat([...new Set(perfiles)].filter(p => p && !memo.tiene('p:' + p)).map(p => ['perfilesPublicos/' + p, 'p:' + p]));
    if (!faltan.length) return;
    const docs = await bd.leerVarios(faltan.map(f => f[0]));
    const listos = faltan.map(([, k], i) => (k.startsWith('p:') && docs[i] ? { id: k.slice(2), ...docs[i] } : docs[i]));
    await fotosAlDia(listos);
    faltan.forEach(([, k], i) => memo.poner(k, 20 * 1000, listos[i]));
  }
  async function tiendasDe(uid, usuario) {
    const ctx = await contexto();
    const bajas = await inhabilitadas(uid);
    return Object.keys((usuario && usuario.configTiendaAll) || {})
      .filter(t => t !== 'general' && usuario.configTiendaAll[t] && typeof usuario.configTiendaAll[t] === 'object')
      .filter(t => !bajas.has(t) && !ctx.ocultas.includes(t))
      .map(t => ({ id: t, nombre: usuario.configTiendaAll[t].nombreTienda || nombreCat(t), categoria: nombreCat(t),
        activa: tieneMargen(usuario.configTiendaAll[t]) || catsDeTienda(t).some(c => tieneMargen(usuario.configTiendaAll[c])) }));
  }
  async function enlaceTiendaRW(uid, usuario, tienda) {
    const cod = String((usuario && usuario.codigoVendedor) || '').trim();
    const consultas = [bd.consultar('slugs', { donde: { uid }, limite: 100 })];
    if (cod) for (const c of new Set([cod, cod.toUpperCase()])) consultas.push(bd.consultar('slugs', { donde: { codigoVendedor: c }, limite: 100 }));
    const docs = (await Promise.all(consultas)).flat();
    const vistos = new Set(), cats = new Set([tienda, ...catsDeTienda(tienda)]), ruta = rutaYSub(tienda);
    const l = docs.filter(d => {
      if (vistos.has(d.id)) return false; vistos.add(d.id);
      const x = d.datos || {}, cfg = x.cfg && typeof x.cfg === 'object' ? x.cfg : {};
      const deEstaTienda = ruta.sub ? x.cat === ruta.cat && cfg._sub === ruta.sub : cats.has(x.cat) && !cfg._sub;
      return SLUG_TIENDA.test(d.id) && deEstaTienda && cfg._producto == null && (x.uid === uid || (cod && String(x.codigoVendedor || '').toUpperCase() === cod.toUpperCase()));
    }).sort((a, b) => num(b.datos.creadoEn) - num(a.datos.creadoEn));
    return l.length ? 'https://revendeways.shop/tienda.html?s=' + encodeURIComponent(l[0].id) : '';
  }
  const aprox = n => Math.round(Number(n) * 100) / 100;
  const marca = t => { let h = 5381; for (const c of t) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };
  const barajar = t => { let h = parseInt(marca(t), 36); h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); h = Math.imul(h ^ (h >>> 13), 0x45d9f3b); return (h ^ (h >>> 16)) >>> 0; };
  async function ubicarDomicilio(direccion, ciudad, provincia) {
    const u = await ubicar(ciudad, provincia), d = limpio(direccion, 120);
    if (!d || !u.ciudad || !deps.buscarDireccion || !/\d/.test(d)) return u;
    try { const x = await deps.buscarDireccion(d, u.ciudad, u.provincia); if (x && km(u, x) !== null && km(u, x) <= 40) return { ...u, lat: aprox(x.lat), lon: aprox(x.lon) }; } catch (_) {  }
    return u;
  }
  async function ubicar(ciudad, provincia) {
    if (!ciudad) return {};
    const k = claveCiudad(ciudad, provincia);
    try {
      const l = await memo.usar('geo:' + k, DIA, () => deps.buscarLocalidades(provincia, ciudad));
      const x = (l || []).find(z => clave(z.nombre) === clave(ciudad)) || null;
      if (x) return { ciudad: x.nombre, provincia: x.provincia, lat: x.lat, lon: x.lon, ciudadClave: claveCiudad(x.nombre, x.provincia) };
    } catch (_) {  }
    return { ciudad: limpio(ciudad, 60), provincia: limpio(provincia, 60), ciudadClave: k };
  }
  async function vinculo(uid) { return (await bd.leer('vinculosRed/' + uid)) || {}; }

  async function perfilVendedor(uid, usuario, extra) {
    const u = usuario || await usuarioRW(uid);
    if (!esVendedor(u)) return null;
    const v = await vinculo(uid);
    let id = v.vendedor;
    if (!id) {
      id = 'v' + azar(12);
      const primero = await bd.crear('vinculosRed/v_' + uid, { perfilId: id });
      if (!primero) id = (await bd.leer('vinculosRed/v_' + uid)).perfilId;
      await bd.guardar('vinculosRed/' + uid, { vendedor: id });
    }
    const actual = await bd.leer('perfilesPublicos/' + id);
    const texto = { ciudad: limpio(u.ciudad, 60), provincia: limpio(u.provincia, 60) };
    const dir = limpio(u.direccion, 120), origen = claveCiudad(texto.ciudad, texto.provincia) + (dir ? '|' + marca(clave(dir)) : '');
    const nuevo = { tipo: 'vendedor', uid, nombre: limpio(u.nombre, 40), apellido: limpio(u.apellido, 40),
      foto: /^https:\/\//.test(u.fotoPerfil || '') ? u.fotoPerfil : '', ...(extra || {}) };
    if (!actual) Object.assign(nuevo, { estrellasSuma: 0, estrellasCant: 0, activo: false, creadoEn: Date.now() }, extra || {});
    if (!actual || actual.ciudadOrigen !== origen) Object.assign(nuevo, { ciudad: '', provincia: '', ciudadClave: '', lat: null, lon: null }, await ubicarDomicilio(dir, texto.ciudad, texto.provincia), { ciudadOrigen: origen });
    const cambia = !actual || Object.keys(nuevo).some(k => JSON.stringify(actual[k]) !== JSON.stringify(nuevo[k]));
    if (cambia) { await bd.guardar('perfilesPublicos/' + id, nuevo); memo.borrar('p:' + id); }
    return { id, ...(actual || {}), ...nuevo };
  }
  async function perfilAlDia(pf, u) {
    if (!pf || pf.tipo !== 'vendedor' || !esVendedor(u)) return pf;
    const foto = /^https:\/\//.test(u.fotoPerfil || '') ? u.fotoPerfil : '', dir = limpio(u.direccion, 120);
    const origen = claveCiudad(limpio(u.ciudad, 60), limpio(u.provincia, 60)) + (dir ? '|' + marca(clave(dir)) : '');
    if (pf.nombre === limpio(u.nombre, 40) && pf.apellido === limpio(u.apellido, 40) && pf.foto === foto && pf.ciudadOrigen === origen) return pf;
    try { return await memo.usar('alDia:' + pf.uid, 20 * 1000, () => perfilVendedor(pf.uid, u)); } catch (_) { return { ...pf, nombre: limpio(u.nombre, 40), apellido: limpio(u.apellido, 40), foto }; }
  }
  const perfilPorId = id => memo.usar('p:' + id, 20 * 1000, async () => {
    if (!/^[vc][a-z0-9]{6,20}$/.test(id || '')) return null;
    const p = await bd.leer('perfilesPublicos/' + id);
    return p ? (await fotosAlDia([{ id, ...p }]))[0] : null;
  });
  async function fotosAlDia(lista) {
    const rev = lista.filter(pf => pf && pf.tipo === 'cliente' && pf.uid && !memo.tiene('fotoC:' + pf.id));
    if (!rev.length) return lista;
    rev.forEach(pf => memo.poner('fotoC:' + pf.id, 60 * MIN, 1));
    try {
      const us = await bd.leerVarios(rev.map(pf => 'usuarios/' + pf.uid));
      const vend = rev.map((pf, i) => [pf, us[i]]).filter(([, u]) => esVendedor(u));
      if (vend.length) {
        const cs = await bd.leerVarios(vend.map(([pf]) => 'usuarioswayshop/' + pf.uid));
        for (let i = 0; i < vend.length; i++) {
          const [pf, u] = vend[i], c = cs[i];
          if (!c || c.foto) continue;
          const f = fotoRevendeWays(u);
          if ((pf.foto || '') !== f) { await bd.guardar('perfilesPublicos/' + pf.id, { foto: f }); pf.foto = f; }
        }
      }
    } catch (_) {}
    return lista;
  }
  function tarjeta(p, desde) {
    if (!p) return null;
    const cliente = p.tipo === 'cliente';
    const d = desde ? km(desde, p) : null;
    return {
      id: p.id, tipo: p.tipo, nombre: p.nombre || 'Usuario',
      apellido: p.apellido || '',
      rol: !cliente || p.rol === 'vendedor' ? 'vendedor' : 'cliente',
      foto: p.foto || '', ciudad: p.ciudad || '', provincia: p.provincia || '',
      ...(cliente ? {} : { estrellas: p.estrellasCant ? Math.round(p.estrellasSuma / p.estrellasCant * 10) / 10 : 0, opiniones: p.estrellasCant || 0, genero: p.genero || '' }),
      ...(d !== null ? { km: d } : {}),
      ...(desde && desde.ciudadClave && desde.ciudadClave === p.ciudadClave ? { mismaCiudad: true } : {}),
    };
  }

  const vencida = p => !!p && ((num(p.dispHasta) > 0 && num(p.dispHasta) <= Date.now()) || (p.dispModo === 'cantidad' && num(p.quedan) <= 0));
  const alDiaPub = p => (p && p.estado === 'activa' && vencida(p) ? { ...p, estado: 'finalizada' } : p);
  function leerDisponible(d) {
    const x = d && typeof d === 'object' ? d : {};
    if (x.modo === 'tiempo') {
      const dias = Math.floor(num(x.dias));
      if (dias < 1 || dias > 90) falla(400, 'Elegí entre 1 y 90 días');
      return { dispModo: 'tiempo', dispHasta: Date.now() + dias * DIA };
    }
    if (x.modo === 'cantidad') {
      const n = Math.floor(num(x.cantidad));
      if (n < 1 || n > 10000) falla(400, 'La cantidad disponible tiene que ser entre 1 y 10.000');
      return { dispModo: 'cantidad', quedan: n };
    }
    return {};
  }
  const disponiblePublico = p => (p.dispModo === 'cantidad' ? { modo: 'cantidad', quedan: Math.max(0, num(p.quedan)) } : num(p.dispHasta) > 0 ? { modo: 'tiempo', hasta: num(p.dispHasta) } : null);
  function alcanzaDisponible(pub, unidades) {
    if (pub && pub.dispModo === 'cantidad' && num(pub.quedan) < unidades) falla(409, num(pub.quedan) > 0 ? `Quedan ${num(pub.quedan)} disponibles` : 'Se agotó la cantidad disponible', { sinStock: true });
  }
  async function devolverDisponible(pub, unidades) {
    await bd.sumar('publicaciones/' + pub.id, { quedan: unidades });
    memo.borrar('recientes'); memo.borrar('datosVendedores'); memo.borrar('pub:' + pub.id);
  }
  async function reservarDisponible(pub, unidades) {
    if (!pub || pub.dispModo !== 'cantidad') return false;
    const r = await bd.sumar('publicaciones/' + pub.id, { quedan: -unidades });
    memo.borrar('recientes'); memo.borrar('datosVendedores'); memo.borrar('pub:' + pub.id);
    let queda = r && Number.isFinite(r.quedan) ? r.quedan : NaN;
    if (!Number.isFinite(queda)) { const d = await bd.leer('publicaciones/' + pub.id); queda = num(d && d.quedan); }
    if (queda < 0) { await devolverDisponible(pub, unidades); falla(409, 'Se agotó la cantidad disponible', { sinStock: true }); }
    return true;
  }
  function mismaCiudadOFalla(comprador, pf) {
    if (!comprador || !comprador.ciudadClave) falla(400, 'Completá tu ciudad en tu perfil para poder comprar', { completarCiudad: true });
    if (!pf || !pf.ciudadClave) falla(409, 'Este vendedor todavía no cargó su ciudad, así que por ahora no se le puede comprar', { otraCiudad: true });
    if (pf.ciudadClave !== comprador.ciudadClave) falla(403, `Solo podés comprar a vendedores de tu ciudad${pf && pf.ciudad ? ` (este vendedor está en ${pf.ciudad})` : ''}`, { otraCiudad: true });
  }
  const pubPorId = async id => {
    if (!/^\d{13}[a-z0-9]{6}$/.test(id || '')) return null;
    const d = await bd.leer('publicaciones/' + id);
    return d ? alDiaPub({ id, ...d }) : null;
  };
  const recientes = () => memo.usar('recientes', 20 * 1000, async () =>
    (await bd.consultar('publicaciones', { limite: 300 })).map(d => alDiaPub({ id: d.id, ...d.datos })).filter(p => p.estado === 'activa'));

  function fotoDeProducto(p) { return [...new Set([p.imagen, ...(p.imagenes || [])].filter(Boolean))].slice(0, 5); }
  function copiaProducto(ctx, u, tienda, cat, prod) {
    const pv = precioVenta(ctx, u, tienda, cat, prod);
    const imgs = fotoDeProducto(prod);
    return { cat, id: Number(prod.id), nombre: limpio(prod.nombre, 140), imagen: imgs[0] || '', imagenes: imgs,
      caracteristicas: (prod.caracteristicas || []).slice(0, 5).map(x => limpio(x, 300)), precio: pv ? pv.precio : 0, antes: pv ? pv.antes : 0 };
  }
  function estadoProducto(ctx, u, tienda, bajas, copia) {
    const prod = productoDe(ctx, copia.cat, copia.id);
    const nada = { precio: 0, antes: 0, pct: 0 };
    if (!prod || prod.eliminado || !hayStock(ctx, u, copia.cat, copia.id)) return { estado: 'sin_stock', ...nada };
    const pv = bajas.has(tienda) ? null : precioVenta(ctx, u, tienda, copia.cat, prod);
    return pv ? { estado: 'ok', ...nada, ...pv } : { estado: 'en_actualizacion', ...nada };
  }
  const VARIANTES = { talles: 'Talle', colores: 'Color', tamanos: 'Tamaño', opciones: 'Opción' };
  const largo = s => [...String(s == null ? '' : s)].length;
  const texto1500 = s => String(s == null ? '' : s).replace(/\r/g, '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, 1500);
  function productoPropio(x, perfilId, pid) {
    x = x && typeof x === 'object' ? x : {};
    const nombre = limpio(x.nombre, 140);
    if (largo(nombre) < 2) falla(400, 'Escribí el nombre del producto', { campo: 'nombre' });
    const precio = Math.round(num(x.precio));
    if (!(precio >= 1 && precio <= 1e8)) falla(400, 'Poné un precio válido', { campo: 'precio' });
    let antes = Math.round(num(x.antes)); if (!(antes > precio && antes <= 1e8)) antes = 0;
    const fotos = fotosPropias(x.fotos, perfilId, 4);
    if (!fotos.length) falla(400, 'Agregá al menos una foto del producto', { campo: 'fotos' });
    const caracteristicas = (Array.isArray(x.caracteristicas) ? x.caracteristicas : []).map(c => limpio(c, 120)).filter(Boolean).slice(0, 12);
    let variantes = null;
    if (x.variantes && VARIANTES[x.variantes.tipo]) {
      const op = [...new Set((Array.isArray(x.variantes.opciones) ? x.variantes.opciones : []).map(o => limpio(o, 40)).filter(Boolean))].slice(0, 30);
      if (op.length) variantes = { tipo: x.variantes.tipo, opciones: op };
    }
    return { pid: pid || azar(8), nombre, descripcion: texto1500(x.descripcion), caracteristicas, variantes, precio, antes, fotos, agotado: false };
  }
  const DURACIONES = { corto: 3, medio: 5, largo: 8 };
  function servicioPropio(x, perfilId, pid) {
    x = x && typeof x === 'object' ? x : {};
    const categoria = limpio(x.categoria, 60);
    if (largo(categoria) < 2) falla(400, 'Elegí la categoría del servicio', { campo: 'categoria' });
    if (!fotosPropias(x.fotos, perfilId, 4).length) falla(400, 'Agregá una imagen del servicio', { campo: 'fotos' });
    if (largo(limpio(x.nombre, 140)) < 2) falla(400, 'Escribí el título del servicio', { campo: 'nombre' });
    const base = productoPropio({ ...x, antes: 0, caracteristicas: [], variantes: { tipo: 'opciones', opciones: x.opciones } }, perfilId, pid);
    return { ...base, servicio: { categoria, modo: x.modo === 'm2' ? 'm2' : 'fijo', duracion: DURACIONES[x.duracion] ? x.duracion : 'medio' } };
  }
  const pesoServicio = (x, m2) => (DURACIONES[x.servicio.duracion] || 5) + (x.servicio.modo === 'm2' ? Math.min(4, Math.ceil(num(m2) / 50)) : 0);
  const sinStockDe = x => (x.variantes ? (x.sinStock || []).filter(o => x.variantes.opciones.includes(o)) : []);
  const propioPublico = x => {
    const sin = sinStockDe(x), todasAgotadas = !!x.variantes && sin.length >= x.variantes.opciones.length;
    return { pid: x.pid, nombre: x.nombre, descripcion: x.descripcion || '', caracteristicas: x.caracteristicas || [], variantes: x.variantes ? { ...x.variantes, sinStock: sin } : null,
      precio: x.precio, antes: x.antes || 0, pct: x.antes > x.precio ? Math.round((1 - x.precio / x.antes) * 100) : 0, imagen: (x.fotos || [])[0] || '', fotos: x.fotos || [], estado: x.agotado || todasAgotadas ? 'sin_stock' : 'ok', ...(x.servicio ? { servicio: x.servicio } : {}) };
  };
  async function autorDeVenta(req, comoVendedor) {
    if (comoVendedor) {
      const { s, u } = await vendedor(req);
      if (!whatsappAR(u.whatsappRevendedor || u.telefono)) falla(400, 'Cargá tu WhatsApp en Revende Ways antes de publicar');
      const pf = await perfilVendedor(s.uid, u, { activo: true });
      return { s, tipo: 'vendedor', perfilId: pf.id, ciudadClave: pf.ciudadClave || '', provincia: pf.provincia || '' };
    }
    const { s, c } = await cliente(req);
    if (!whatsappAR(c.whatsapp)) falla(400, 'Cargá tu WhatsApp en "Mis datos" para que te puedan escribir', { campo: 'whatsapp' });
    return { s, tipo: 'cliente', perfilId: c.perfilId, ciudadClave: c.ciudadClave || '', provincia: c.provincia || '' };
  }
  async function whatsappDelAutor(pub) {
    if (pub.autorTipo === 'vendedor') { const u = await usuarioRW(pub.uid); return whatsappAR(u && (u.whatsappRevendedor || u.telefono)); }
    const { c } = await datosClienteRed(pub.uid); return whatsappAR(c && c.whatsapp);
  }
  async function hidratar(pub, desde) {
    let autor = await perfilPorId(pub.autorId);
    if (pub.autorTipo === 'vendedor') autor = await perfilAlDia(autor, await usuarioRW(pub.uid));
    const salida = { id: pub.id, tipo: pub.tipo, texto: pub.texto || '', fotos: pub.fotos || [], creadoEn: pub.creadoEn,
      estado: pub.estado, autor: tarjeta(autor, desde) || { id: '', nombre: 'Usuario', apellido: '', tipo: 'cliente' },
      titulo: pub.titulo || '', meGusta: Math.max(0, num(pub.meGusta)), comentarios: Math.max(0, num(pub.comentarios)) };
    { const disp = disponiblePublico(pub); if (disp) salida.disponible = disp; }
    if (Array.isArray(pub.ultimosMG) && pub.ultimosMG.length && num(pub.meGusta) > 0) {
      const l = []; for (const id of pub.ultimosMG.slice(0, 3)) { const x = await perfilPorId(id); if (x) l.push({ id: x.id, nombre: x.nombre, apellido: x.apellido || '', foto: x.foto || '' }); }
      if (l.length) salida.ultimosMG = l;
    }
    { const col = autor && (await esteticaVisible(autor)).colores; if (col && Object.keys(col).length) salida.colores = col; }
    if (pub.tipo === 'venta') { salida.propios = (pub.propios || []).map(propioPublico); if (pub.servicio) salida.servicio = true; return salida; }
    if (pub.autorTipo !== 'vendedor') return salida;
    const [ctx, u] = await Promise.all([contexto(), usuarioRW(pub.uid)]);
    const bajas = await inhabilitadas(pub.uid);
    salida.tienda = pub.tienda;
    salida.categoria = nombreCat(pub.tienda);
    const vivoDe = c => {
      const e = estadoProducto(ctx, u, pub.tienda, bajas, c), prod = productoDe(ctx, c.cat, c.id);
      const imgs = prod && !prod.eliminado ? fotoDeProducto(prod) : [];
      return { cat: c.cat, id: c.id, nombre: prod && !prod.eliminado && prod.nombre ? limpio(prod.nombre, 140) : c.nombre,
        imagen: imgs[0] || c.imagen, caracteristicas: prod && !prod.eliminado && prod.caracteristicas ? [].concat(prod.caracteristicas).slice(0, 5).map(x => limpio(x, 300)) : (c.caracteristicas || []),
        precio: e.precio || c.precio, antes: e.antes || c.antes, pct: e.pct || 0, estado: e.estado };
    };
    let copias = pub.productos || [];
    const vivo = pub.tipo === 'combo' ? await memo.usar('combo:' + pub.uid + ':' + pub.combo.id, 20 * 1000, () => bd.leer(`usuarios/${pub.uid}/combos/${pub.combo.id}`)) : null;
    if (vivo && Array.isArray(vivo.productos) && vivo.productos.length) {
      const ahora = vivo.productos.map(x => {
        const guardada = copias.find(c => Number(c.id) === idNumero(x.id));
        if (guardada) return guardada;
        const e = buscarEnTienda(ctx, pub.tienda, x.id, x.nombre);
        return e && e.prod ? { cat: e.cat, id: Number(e.prod.id), nombre: limpio(e.prod.nombre, 140), imagen: fotoDeProducto(e.prod)[0] || '', caracteristicas: [], precio: 0, antes: 0 }
          : { cat: '', id: idNumero(x.id), nombre: limpio(x.nombre, 140) || 'Producto', imagen: fotoGuardada(x.imagen), caracteristicas: [], precio: num(x.precio), antes: 0 };
      });
      copias = ahora;
    }
    salida.productos = copias.map(vivoDe);
    if (pub.tipo === 'combo') {
      const vigente = !!vivo && vivo.activo !== false;
      const peor = salida.productos.some(p => p.estado === 'sin_stock') ? 'sin_stock'
        : (!vigente || salida.productos.some(p => p.estado !== 'ok')) ? 'en_actualizacion' : 'ok';
      salida.combo = { id: pub.combo.id, nombre: vigente && vivo.nombre ? limpio(vivo.nombre, 80) : pub.combo.nombre, precio: num(vigente ? vivo.precioFinal : pub.combo.precio),
        antes: salida.productos.reduce((s, p) => s + num(p.antes || p.precio), 0), estado: peor };
    }
    if (pub.tipo === 'promocion') {
      const promo = promoDe(u, pub.tienda, pub.tienda);
      salida.promocion = { nombre: promo && promo.nombre ? limpio(promo.nombre, 80) : pub.promocion.nombre, activa: !!promo };
      if (pub.promocion && pub.promocion.regalo) {
        const regalo = regaloDe(u, pub.tienda);
        salida.promocion.regalo = { condicionDe: regalo ? regalo.condicionDe : num(pub.promocion.regalo.condicionDe) };
        salida.promocion.activa = !!regalo;
        if (/^https:\/\/revendeways\.shop\/tienda\.html\?s=[a-z0-9-]+$/i.test(pub.enlaceTienda || '')) salida.enlaceTienda = pub.enlaceTienda;
      }
    }
    return salida;
  }
  async function pagina(lista, pag, desde, bloqueados, tam = 10) {
    const visibles = lista.filter(p => !(bloqueados || []).includes(p.autorId));
    const ini = Math.max(0, num(pag)), fin = ini + tam;
    const tanda = visibles.slice(ini, fin);
    await Promise.all([contexto(), inhabilitadas(''), precargar(tanda.filter(p => p.autorTipo === 'vendedor').map(p => p.uid), tanda.flatMap(p => [p.autorId, ...(Array.isArray(p.ultimosMG) ? p.ultimosMG : [])]))]);
    const items = await Promise.all(tanda.map(p => hidratar(p, desde)));
    return { publicaciones: items, siguiente: fin < visibles.length ? fin : null };
  }

  async function sesion(req, obligatoria = true) {
    const t = ((req.headers.get('Authorization') || '').match(/^Bearer\s+(.+)$/i) || [])[1];
    const s = t ? await deps.verificarToken(t) : null;
    if (!s && obligatoria) falla(401, 'Iniciá sesión para continuar', { ingresar: true });
    return s;
  }
  const SOLO_CLIENTES = 'Esta cuenta es de vendedor. Publicá y administrá tus ventas desde tu perfil en Revende Ways.';
  async function cuentaDeVendedor(s) {
    if (esVendedor(await usuarioRW(s.uid))) return true;
    const correos = [...new Set([s.email, String(s.email || '').toLowerCase()])].filter(Boolean);
    for (const email of correos) if ((await bd.consultar('usuarios', { donde: { email }, limite: 3 })).some(d => esVendedor(d.datos))) return true;
    return false;
  }
  async function cliente(req) {
    const s = await sesion(req);
    const { c, ruta } = await datosClienteRed(s.uid);
    if (!c) falla(403, 'Registrate para continuar', { registrarse: true });
    return { s, c, ruta };
  }
  async function miembro(req) {
    const s = await sesion(req);
    const { c } = await datosClienteRed(s.uid);
    const u = await usuarioRW(s.uid);
    if (!c && !esVendedor(u)) falla(403, 'Creá tu cuenta para continuar', { registrarse: true });
    if (c) return { s, c, lugar: lugarDe(c), bloqueados: c.bloqueados || [] };
    const p = (await vinculo(s.uid)).vendedor, pf = p && await perfilPorId(p);
    return { s, lugar: pf ? lugarDe(pf) : null, bloqueados: [] };
  }
  async function visitante(req) {
    const s = await sesion(req, false);
    if (!s) return { s: null, lugar: null, bloqueados: [] };
    try { return await miembro(req); } catch (_) { return { s: null, lugar: null, bloqueados: [] }; }
  }
  async function vendedor(req) {
    const s = await sesion(req);
    const u = await usuarioRW(s.uid);
    if (!esVendedor(u)) falla(403, 'Esta función es para revendedores de Revende Ways');
    return { s, u };
  }
  async function limitar(uid, accion, max) {
    const dia = new Date(Date.now() - 3 * 60 * MIN).toISOString().slice(0, 10);
    const ruta = `limitesRed/${dia}_${accion}_${uid}`;
    const d = await bd.leer(ruta);
    if (d && d.n >= max) falla(429, 'Llegaste al límite de hoy para esta acción. Probá de nuevo mañana.');
    await bd.sumar(ruta, { n: 1 });
  }
  async function cuerpo(req) {
    let b; try { b = await req.json(); } catch (_) { falla(400, 'No pudimos leer los datos enviados'); }
    if (!b || typeof b !== 'object' || Array.isArray(b)) falla(400, 'No pudimos leer los datos enviados');
    return b;
  }
  const faltantes = c => [
    ['nombre', 'Nombre'], ['apellido', 'Apellido'], ['whatsapp', 'WhatsApp'], ['direccion', 'Dirección'], ['direccionAlternativa', 'Dirección alternativa o referencia'],
    ['provincia', 'Provincia'], ['ciudad', 'Ciudad'], ['codigoPostal', 'Código postal'],
  ].filter(([k]) => vacio(c[k])).map(([campo, nombre]) => ({ campo, nombre }));

  async function sumarAfinidad(uid, autorId, puntos) {
    if (!uid || !autorId) return;
    const r = 'afinidadRed/' + uid, d = (await bd.leer(r)) || {}, m = d.autores && typeof d.autores === 'object' ? d.autores : {};
    const v = m[autorId];
    m[autorId] = { p: Math.round(((v ? enfriar(v.p, v.t) : 0) + puntos) * 100) / 100, t: Date.now() };
    await bd.guardar(r, { autores: Object.fromEntries(Object.entries(m).sort((a, b) => enfriar(b[1].p, b[1].t) - enfriar(a[1].p, a[1].t)).slice(0, 60)) });
  }
  const afinidadDe = async uid => (uid ? ((await bd.leer('afinidadRed/' + uid)) || {}).autores || {} : {});
  async function avisar(paraUid, dePerfil, accion, extra = {}, unaVez) {
    if (!paraUid || !dePerfil) return;
    const de = await perfilPorId(dePerfil);
    if (!de || de.uid === paraUid) return;
    if (unaVez && !(await bd.crear(`avisosRed/${accion}_${unaVez}_${dePerfil}`, { creadoEn: Date.now() }))) return;
    await bd.guardar('notificacionesRed/' + idReciente(), { uid: paraUid, de: dePerfil, accion, leida: false, creadoEn: Date.now(), ...extra });
    await avisoAlCelular(paraUid, de, accion, extra);
  }
  const PUSH_TEXTO = {
    megusta_pub: (n, x) => ['❤️ Nuevo me gusta', `A ${n} le gusta tu publicación${x.titulo ? ` «${limpio(x.titulo, 60)}»` : ''}`],
    megusta_com: (n, x) => ['❤️ Nuevo me gusta', `A ${n} le gusta tu comentario${x.texto ? `: «${limpio(x.texto, 60)}»` : ''}`],
    megusta_perfil: n => ['❤️ Nuevo me gusta', `A ${n} le gusta tu perfil`],
    megusta_tienda: (n, x) => ['❤️ Nuevo me gusta', `A ${n} le gusta tu tienda${x.tiendaNombre ? ` «${limpio(x.tiendaNombre, 40)}»` : ''}`],
    megusta_catalogo: n => ['❤️ Nuevo me gusta', `A ${n} le gusta tu catálogo`],
    megusta_foto: n => ['❤️ Nuevo me gusta', `A ${n} le gusta tu foto`],
    comentario: (n, x) => ['💬 Nuevo comentario', `${n} comentó tu publicación${x.texto ? `: «${limpio(x.texto, 60)}»` : ''}`],
    respuesta: (n, x) => ['💬 Te respondieron', `${n} respondió tu comentario${x.texto ? `: «${limpio(x.texto, 60)}»` : ''}`],
    comentario_perfil: (n, x) => ['💬 Nuevo comentario', `${n} comentó en tu perfil${x.texto ? `: «${limpio(x.texto, 60)}»` : ''}`],
    respuesta_perfil: (n, x) => ['💬 Te respondieron', `${n} respondió tu comentario${x.texto ? `: «${limpio(x.texto, 60)}»` : ''}`],
    compartio_pub: (n, x) => ['🔁 Compartieron tu publicación', `${n} compartió tu publicación${x.titulo ? ` «${limpio(x.titulo, 60)}»` : ''}`],
    compartio_tienda: (n, x) => ['🔁 Compartieron tu tienda', `${n} compartió tu tienda${x.tiendaNombre ? ` «${limpio(x.tiendaNombre, 40)}»` : ''}`],
    plan_prueba: n => ['🎉 Primera venta confirmada', `${n} confirmó que recibió su pedido. Ya podés activar tus 30 días gratis del Plan Pago.`],
    compra_presupuesto: (n, x) => ['🧾 Te mandaron un presupuesto', `${n} te pasó un presupuesto de ${pesosAR(x.monto)}. Entrá para aceptarlo.`],
    compra_turno: (n, x) => ['📅 Te propusieron un turno', `${n} te propone ${x.cuando}. Entrá para aceptarlo.`],
    compra_turno_manana: (n, x) => ['⏰ Recordatorio de tu turno', `Tenés turno con ${n} ${x.cuando}.`],
    compra_turno_30: (n, x) => ['⏰ Tu turno es en 30 minutos', `Con ${n}, ${x.cuando}.`],
    serv_presupuesto_ok: (n, x) => ['✅ Aceptaron tu presupuesto', `${n} aceptó tu presupuesto de ${pesosAR(x.monto)}.`],
    serv_presupuesto_no: (n, x) => ['🧾 Presupuesto rechazado', `${n} no aceptó tu presupuesto de ${pesosAR(x.monto)}.`],
    serv_turno_ok: (n, x) => ['✅ Turno confirmado', `${n} aceptó el turno: ${x.cuando}.`],
    serv_turno_no: (n, x) => ['📅 Te pidieron otro horario', `${n} no puede ${x.cuando}. Proponele otro turno.`],
    serv_turno_manana: (n, x) => ['⏰ Recordatorio de turno', `Tenés turno con ${n} ${x.cuando}.`],
    serv_turno_30: (n, x) => ['⏰ Turno en 30 minutos', `Con ${n}, ${x.cuando}.`],
  };
  const tienePush = uid => memo.usar('tienePush:' + uid, 5 * MIN, async () => (await bd.consultar('pushRed', { donde: { uid }, limite: 1 })).length > 0);
  async function avisoAlCelular(paraUid, de, accion, extra) {
    try {
      const f = PUSH_TEXTO[accion]; if (!f || !(await tienePush(paraUid))) return;
      const cosa = extra.compra ? 'c' + extra.compra : extra.pub ? 'p' + extra.pub : extra.tienda ? 't' + extra.tienda : extra.objeto ? 'o' + extra.objeto : 'v' + (extra.vendedor || '');
      if (!(await bd.crear(`avisosRed/push_${paraUid}_${accion}_${cosa}_${Math.floor(Date.now() / (10 * MIN))}`.replace(/[^\w-]/g, '_').slice(0, 300), { creadoEn: Date.now() }))) return;
      const [titulo, texto] = f(primerNombre(de.nombre) || 'Alguien', extra);
      const enlace = '/redsocial' + (/^compra_/.test(accion) ? '#/compras/contrataciones' : /^serv_/.test(accion) ? '#/pedidos-recibidos' : extra.pub ? '#/publicacion/' + extra.pub : /perfil/.test(accion) || extra.calif ? '#/yo/comentarios' : '#/yo');
      await Promise.race([empujar(paraUid, { titulo, texto, enlace, tag: 'ws-' + accion + '-' + cosa }), new Promise(r => setTimeout(r, 2500))]);
    } catch (e) { console.warn('aviso al celular:', e && e.message); }
  }
  async function anularAvisos(paraUid, dePerfil, acciones, coincide, unaVez) {
    if (!paraUid || !dePerfil) return;
    if (unaVez) await bd.borrar(`avisosRed/${unaVez}_${dePerfil}`);
    const l = await bd.consultar('notificacionesRed', { donde: { uid: paraUid }, limite: 200 });
    await Promise.all(l.filter(d => d.datos.de === dePerfil && acciones.includes(d.datos.accion) && !d.datos.anulada && coincide(d.datos))
      .map(d => bd.guardar('notificacionesRed/' + d.id, { anulada: true, leida: true })));
  }
  const DESHECHOS = ['dejo_seguir', 'quito_megusta', 'borro_comentario', 'borro_calif'];
  async function avisarDeshecho(paraUid, dePerfil, accion, extra, clave) {
    if (!paraUid || !dePerfil) return;
    await avisar(paraUid, dePerfil, accion, extra, clave);
  }
  const rehecho = (paraUid, dePerfil, accion, clave) => anularAvisos(paraUid, dePerfil, [accion], () => true, accion + '_' + clave);
  const mandarPush = deps.enviarPush || ((sub, datos) => enviarPush(env, sub, datos));
  const idPush = async endpoint => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint)))].map(b => b.toString(16).padStart(2, '0')).join('');
  async function empujar(uid, datos) {
    const l = await bd.consultar('pushRed', { donde: { uid }, limite: 10 });
    await Promise.all(l.map(async d => { if ((await mandarPush(d.datos, datos)) === 'vencida') await bd.borrar('pushRed/' + d.id); }));
  }
  const tituloPub = pub => limpio(pub.titulo || (pub.combo && pub.combo.nombre) || (pub.promocion && pub.promocion.nombre) || pub.texto || '', 80);
  async function sumarInteraccion(pub, uid, tipo, puntos) {
    if (!pub || pub.uid === uid) return;
    if (await bd.crear(`interaccionesRed/${pub.id}_${tipo}_${uid}`, { publicacion: pub.id, tipo, creadoEn: Date.now() })) await bd.sumar('publicaciones/' + pub.id, { interacciones: puntos });
  }

  const VIDA_MEDIA = 14 * DIA;
  const enfriar = (puntos, ts) => puntos * Math.pow(0.5, (Date.now() - ts) / VIDA_MEDIA);
  async function anotarInteres(uid, { texto = '', cat = null, precio = 0, peso = 1 }) {
    const i = (await bd.leer('interesesCliente/' + uid)) || {};
    if (i.apagado) return;
    const pal = i.palabras || {}, cats = i.categorias || {};
    const sumar = (m, k, p) => { const v = m[k]; m[k] = { p: Math.round(((v ? enfriar(v.p, v.t) : 0) + p) * 100) / 100, t: Date.now() }; };
    for (const t of tokens(texto)) {
      sumar(pal, t, peso);
      const c = categoriaDePalabra(t);
      if (c) sumar(cats, c, peso);
    }
    if (cat) sumar(cats, cat, peso);
    const podar = (m, n) => Object.fromEntries(Object.entries(m).sort((a, b) => enfriar(b[1].p, b[1].t) - enfriar(a[1].p, a[1].t)).slice(0, n));
    const previo = num(i.precio);
    await bd.guardar('interesesCliente/' + uid, { palabras: podar(pal, 40), categorias: podar(cats, 12),
      precio: precio > 0 ? Math.round(previo ? previo * 0.7 + precio * 0.3 : precio) : previo, actualizadoEn: Date.now() });
  }
  function puntaje(item, intereses, desde, autor) {
    const palItem = tokens(item.nombre);
    let p = 0;
    for (const [t, v] of Object.entries(intereses.palabras || {})) {
      const sim = Math.max(0, ...palItem.map(x => parecidas(t, x)));
      if (sim) p += 3 * sim * Math.min(3, enfriar(v.p, v.t));
    }
    const c = (intereses.categorias || {})[item.cat] || (item.cat === 'belleza_perfume' && (intereses.categorias || {}).perfumes);
    if (c) p += 4 * Math.min(3, enfriar(c.p, c.t));
    if (!p) return 0;
    if (intereses.precio && item.precio) p += 2 * Math.max(0, 1 - Math.abs(item.precio - intereses.precio) / intereses.precio);
    if (desde && autor) {
      const d = km(desde, autor);
      if (desde.ciudadClave && desde.ciudadClave === autor.ciudadClave) p += 3;
      else if (d !== null && d < 60) p += 2;
      else if (desde.provincia && clave(desde.provincia) === clave(autor.provincia)) p += 1;
    }
    return p;
  }
  const lugarDe = c => (c ? { lat: punto(c).lat, lon: punto(c).lon, ciudadClave: c.ciudadClave, provincia: c.provincia } : null);

  const rutas = [];
  const ruta = (metodo, patron, fn) => rutas.push({ metodo, re: new RegExp('^/api' + patron.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), fn });

  ruta('GET', '/salud', async () => ({ servicio: 'red-social', hora: new Date().toISOString() }));

  ruta('GET', '/ciudades', async ({ q }) => {
    const provincia = limpio(q.get('provincia'), 60), texto = limpio(q.get('q'), 60);
    if (texto.length < 2) return { ciudades: [] };
    const l = await memo.usar('geo:' + clave(provincia) + ':' + clave(texto), DIA, () => deps.buscarLocalidades(provincia, texto)).catch(() => []);
    const vistas = new Set();
    return { ciudades: l.filter(x => { const k = claveCiudad(x.nombre, x.provincia); return vistas.has(k) ? false : vistas.add(k); })
      .slice(0, 12).map(x => ({ nombre: x.nombre, provincia: x.provincia })) };
  });

  async function visitante(req) {
    const s = await sesion(req, false);
    const c = s ? (await datosClienteRed(s.uid)).c : null;
    if (c) return { s, c, lugar: lugarDe(c), bloqueados: c.bloqueados || [] };
    if (s) { const v = await vinculo(s.uid); const p = v.vendedor && await perfilPorId(v.vendedor); if (p) return { s, lugar: lugarDe(p), bloqueados: [] }; }
    return { s, lugar: null, bloqueados: [] };
  }
  function conUbicacion(v, req) {
    const m = /^(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)$/.exec(req.headers.get('X-Ubicacion') || '');
    if (m && Math.abs(Number(m[1])) <= 90 && Math.abs(Number(m[2])) <= 180) v.lugar = { ...(v.lugar || {}), lat: aprox(m[1]), lon: aprox(m[2]) };
  }
  async function puntosParaVos(v, l) {
    const af = await afinidadDe(v.s && v.s.uid), ahora = Date.now();
    const sigo = new Set(v.s ? (await bd.consultar('seguidoresRed', { donde: { uid: v.s.uid }, limite: 500 })).map(d => d.datos.seguido) : []);
    const leCompre = new Set(v.s ? (await bd.consultar('clientesVendedorRed', { donde: { clienteUid: v.s.uid }, limite: 300 })).map(d => d.datos.vendedorPerfil) : []);
    const miCiudad = v.lugar && v.lugar.ciudadClave, deMiCiudad = {};
    if (miCiudad) {
      await precargar([], l.map(p => p.autorId));
      for (const id of new Set(l.map(p => p.autorId))) { const pf = await perfilPorId(id); deMiCiudad[id] = !!pf && pf.ciudadClave === miCiudad; }
    }
    return p => {
      const edad = Math.max(0, ahora - num(p.creadoEn)), a = af[p.autorId];
      return (sigo.has(p.autorId) ? 40 : 0) + (leCompre.has(p.autorId) ? 20 : 0) + (deMiCiudad[p.autorId] ? 30 * Math.pow(0.5, edad / DIA) : 0)
        + Math.min(24, a ? enfriar(a.p, a.t) * 2 : 0) + Math.min(20, 3 * Math.log2(1 + Math.max(0, puntosFeed(p))))
        + 8 * Math.pow(0.5, edad / (2 * DIA));
    };
  }
  const usoValido = u => (u === 'todo' ? 'vendedor' : ['cliente', 'vendedor', 'servicios'].includes(u) ? u : '');
  const SINONIMOS_OFICIO = {
    electricista: 'luz electricidad enchufe cable tablero corte lampara instalacion electrica disyuntor termica',
    plomero: 'cano canos canilla agua perdida inodoro desagote destapacion griferia sanitario cloaca',
    gasista: 'gas estufa calefon garrafa termotanque cocina matriculado',
    desarrollador: 'web app aplicacion pagina sitio sistema software programador programacion tienda online',
    pintor: 'pintura pintar pared paredes frente esmalte',
    albanil: 'obra revoque ladrillo construccion ampliacion contrapiso losa',
    carpintero: 'madera mueble muebles placard puerta',
    cerrajero: 'llave llaves cerradura candado',
    jardinero: 'pasto jardin poda cesped parque',
    mecanico: 'auto motor moto service frenos',
    peluquero: 'pelo corte peinado tintura barberia',
    tecnico: 'reparacion arreglo heladera lavarropas aire acondicionado celular computadora pc notebook',
    fletero: 'flete mudanza traslado camioneta',
    limpieza: 'limpiar limpieza casa oficina vidrios',
    fotografo: 'fotos foto fotografia evento casamiento cumpleanos',
    profesor: 'clases clase apoyo escolar particular ingles matematica',
    disenador: 'diseno logo flyer redes marca',
    contador: 'impuestos monotributo afip contabilidad balance',
    abogado: 'legal juicio contrato abogacia',
    herrero: 'reja rejas porton soldadura hierro',
    techista: 'techo techos membrana goteras',
    vidriero: 'vidrio vidrios ventana espejo',
    tapicero: 'tapizado sillon sillones',
    costurera: 'costura arreglo ropa ruedo',
    maquilladora: 'maquillaje',
    manicura: 'unas esmaltado',
    masajista: 'masajes masaje',
    paseador: 'perro perros mascotas paseo',
    veterinario: 'mascota mascotas perro gato vacuna',
    catering: 'comida evento lunch catering torta',
    dj: 'musica fiesta sonido',
  };
  function palabrasOficio(propios) {
    const w = new Set();
    for (const x of propios || []) {
      if (!x.servicio) continue;
      for (const t of tokens(`${x.servicio.categoria} ${x.nombre}`)) { w.add(t); const sin = SINONIMOS_OFICIO[t]; if (sin) sin.split(' ').forEach(z => w.add(z)); }
    }
    return [...w];
  }
  const coincideOficio = (p, palabras) => !!palabras.length && tokens(`${p.titulo || ''} ${p.texto || ''}`).some(t => palabras.some(o => parecidas(o, t) >= 0.7));
  ruta('GET', '/inicio', async ({ req, q }) => {
    const v = await visitante(req);
    let l = await recientes();
    const zona = q.get('zona');
    if (zona && !['parati', 'recientes'].includes(zona) && !v.c) falla(401, 'Iniciá sesión para continuar', { ingresar: true });
    const ver = q.get('ver') === 'todo' ? 'vendedor' : q.get('ver');
    if (zona === 'parati') {
      const pts = await puntosParaVos(v, l);
      l = l.map(p => [pts(p), p]).sort((a, b) => b[0] - a[0] || (a[1].id < b[1].id ? -1 : 1)).map(x => x[1]);
    }
    const ORDEN_VER = { cliente: ['venta', 'consulta', 'experiencia'], vendedor: ['consulta', 'venta', 'experiencia'] };
    if (ORDEN_VER[ver]) {
      const grupo = p => p.tipo === 'cliente' ? 'consulta' : p.tipo === 'experiencia' ? 'experiencia' : 'venta';
      l = l.map((p, i) => [ORDEN_VER[ver].indexOf(grupo(p)), i, p]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
    }
    if (ver === 'servicios') {
      const mias = v.s ? l.filter(p => p.uid === v.s.uid && p.servicio) : [];
      const palabras = palabrasOficio(mias.flatMap(p => p.propios || []));
      const cons = l.filter(p => p.tipo === 'cliente').map((p, i) => [coincideOficio(p, palabras) ? 1 : 0, i, p]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(x => x[2]);
      const serv = l.filter(p => p.servicio && p.tipo !== 'cliente'), resto = l.filter(p => p.tipo !== 'cliente' && !p.servicio), out = [];
      let j = 0;
      cons.forEach((p, i) => { out.push(p); if ((i + 1) % 3 === 0 && j < serv.length) out.push(serv[j++]); });
      l = [...out, ...serv.slice(j), ...resto];
    }
    if (zona === 'recientes') {
      l = l.filter(p => p.tipo !== 'cliente');
      const rango = String(q.get('km') || 'pais');
      l = await enRango(v, req, l, rango);
      if (rango !== 'ciudad') l = l.slice().sort((a, b) => puntosFeed(b) - puntosFeed(a) || (a.id < b.id ? -1 : 1));
    }
    if (zona === 'ciudad') {
      if (!v.lugar || !v.lugar.ciudadClave) falla(400, 'Completá tu ciudad en tu perfil para ver las publicaciones de tu ciudad', { completarCiudad: true });
      await precargar([], l.map(p => p.autorId));
      const enCiudad = {};
      for (const id of new Set(l.map(p => p.autorId))) { const pf = await perfilPorId(id); enCiudad[id] = !!pf && pf.ciudadClave === v.lugar.ciudadClave; }
      l = l.filter(p => enCiudad[p.autorId]);
      const semilla = q.get('orden') === 'azar' && limpio(q.get('semilla'), 20);
      l = semilla ? l.map(p => [barajar(semilla + p.id), p]).sort((a, b) => a[0] - b[0]).map(x => x[1])
        : l.slice().sort((a, b) => num(b.interacciones) - num(a.interacciones) || (a.id < b.id ? -1 : 1));
    }
    if (zona === 'cercanos') {
      conUbicacion(v, req);
      if (!v.lugar || vacio(v.lugar.lat)) falla(400, 'Permití la ubicación en tu teléfono, o completá tu domicilio en tu perfil', { completarCiudad: true });
      l = l.filter(p => p.autorTipo === 'vendedor');
      await precargar([], l.map(p => p.autorId));
      const dist = {};
      for (const id of new Set(l.map(p => p.autorId))) { const d = km(v.lugar, await perfilPorId(id)); dist[id] = d === null ? 1e6 : d; }
      l = l.slice().sort((a, b) => dist[a.autorId] - dist[b.autorId] || (a.id < b.id ? -1 : 1));
    }
    return pagina(l, q.get('desde'), v.lugar, v.bloqueados);
  });
  async function enRango(v, req, l, rango) {
    if (rango === 'pais') return l;
    if (!v.s) falla(401, 'Iniciá sesión para elegir una distancia', { ingresar: true });
    conUbicacion(v, req);
    await precargar([], l.map(p => p.autorId));
    const ok = {}, max = rango === 'ciudad' ? 0 : Math.min(2000, Math.max(1, num(rango)));
    if (rango === 'ciudad' && (!v.lugar || !v.lugar.ciudadClave)) falla(400, 'Completá tu ciudad en tu perfil para ver las publicaciones de tu ciudad', { completarCiudad: true });
    if (max && (!v.lugar || vacio(v.lugar.lat))) falla(400, 'Permití la ubicación en tu teléfono, o completá tu domicilio en tu perfil', { completarCiudad: true });
    for (const id of new Set(l.map(p => p.autorId))) {
      const pf = await perfilPorId(id), misma = !!pf && !!v.lugar.ciudadClave && pf.ciudadClave === v.lugar.ciudadClave, d = pf && max ? km(v.lugar, pf) : null;
      ok[id] = !!pf && (misma || (max ? d !== null && d <= max : false));
    }
    return l.filter(p => ok[p.autorId]);
  }
  const puntosFeed = p => num(p.meGusta) + 2 * num(p.comentarios) + num(p.interacciones);
  ruta('GET', '/ranking', async ({ req, q }) => {
    const v = await visitante(req);
    const l = await enRango(v, req, (await recientes()).filter(p => p.tipo !== 'cliente' && p.tipo !== 'experiencia'), String(q.get('km') || 'pais'));
    const pts = new Map();
    for (const p of l) {
      const k = p.uid || p.autorId, x = pts.get(k) || { pts: 0, pubs: 0, ids: new Set() };
      x.pts += puntosFeed(p); x.pubs++; x.ids.add(p.autorId); pts.set(k, x);
    }
    const grupos = [...pts.values()].filter(x => ![...x.ids].some(id => v.bloqueados.includes(id)));
    await precargar([], grupos.flatMap(x => [...x.ids]));
    const salida = [], vistos = new Set();
    for (const x of grupos) {
      let pf = null;
      for (const id of [...x.ids].sort((a, b) => (a[0] === 'v' ? 0 : 1) - (b[0] === 'v' ? 0 : 1) || (a < b ? -1 : 1))) { pf = await perfilPorId(id); if (pf) break; }
      if (!pf || vistos.has(pf.id)) continue;
      vistos.add(pf.id);
      const est = pf.estrellasCant ? pf.estrellasSuma / pf.estrellasCant : 0;
      salida.push({ pts: x.pts + num(pf.seguidores) * 2 + est * num(pf.estrellasCant), perfil: tarjeta(pf, v.lugar), publicaciones: x.pubs });
    }
    salida.sort((a, b) => b.pts - a.pts || (a.perfil.id < b.perfil.id ? -1 : 1));
    return { ranking: salida.slice(0, 10).map(({ perfil, publicaciones, pts: p }) => ({ perfil, publicaciones, puntos: Math.round(p) })) };
  });
  async function rehacerIndice() {
    await Promise.all([contexto(), inhabilitadas('')]);
    const l = [];
    for (const d of await bd.consultar('usuarios', { limite: 1000, campos: ['codigoVendedor', 'configTiendaAll', 'ciudad', 'provincia'] })) {
      if (!esVendedor(d.datos)) continue;
      const t = (await tiendasDe(d.id, d.datos)).filter(x => x.activa).map(x => x.id);
      if (t.length) l.push([d.id, claveCiudad(d.datos.ciudad, d.datos.provincia), t]);
    }
    await bd.guardar('indicesRed/tiendas', { hechoEn: Date.now(), tiendas: JSON.stringify(l) });
    memo.borrar('indiceTiendas');
    return l;
  }
  const indiceTiendas = fondo => memo.usar('indiceTiendas', 2 * MIN, async () => {
    const d = await bd.leer('indicesRed/tiendas');
    if (!d) return rehacerIndice();
    if (Date.now() - num(d.hechoEn) > 30 * MIN) fondo(rehacerIndice());
    return JSON.parse(d.tiendas);
  });
  const actividadSemana = () => memo.usar('actividadSemana', 10 * MIN, async () => {
    const desde = Date.now() - 7 * DIA, n = new Map(), suma = (uid, k = 1) => { if (uid) n.set(uid, (n.get(uid) || 0) + k); };
    const [vends, clis, notis, pubs] = await Promise.all([vendedoresActivos(), clientesActivos(), bd.consultar('notificacionesRed', { limite: 3000 }), recientes()]);
    const uidDe = new Map([...clis, ...vends].map(p => [p.id, p.uid || p.id]));
    for (const d of notis) { const x = d.datos; if (num(x.creadoEn) >= desde && !x.anulada) suma(uidDe.get(x.de)); }
    for (const p of pubs) if (num(p.creadoEn) >= desde) suma(p.uid || p.autorId, 3);
    return { n, registrados: new Set(vends.map(p => p.uid || p.id)) };
  });
  const puntosActividad = (act, uid) => Math.min(3, (act.n.get(uid) || 0) / 5);
  const activoSemana = (act, uid) => act.registrados.has(uid) && (act.n.get(uid) || 0) > 0;
  async function productosPublicados(texto, desde, v, fondo, parcial = false) {
    const ts = tokens(texto), POR_TANDA = 20;
    const ultimaEscribiendo = parcial && ts.length && clave(texto).split(' ').pop() === ts[ts.length - 1];
    if (!ts.length) return { productos: [], siguiente: null };
    const [ctx, indice, pubs, act] = await Promise.all([contexto(), indiceTiendas(fondo), recientes(), actividadSemana()]);
    const oferta = {}, publicado = {}, miCiudad = v.lugar && v.lugar.ciudadClave;
    const sumar = (uid, ciudad, t) => { if (!activoSemana(act, uid)) return; for (const cat of catsDeTienda(t)) { const l = listaDeCat(cat), m = oferta[l] = oferta[l] || new Map(); if (!m.has(uid)) m.set(uid, { uid, t, cat, cerca: !!miCiudad && ciudad === miCiudad }); } };
    for (const p of pubs) if (p.autorTipo === 'vendedor') { sumar(p.uid, p.ciudadClave, p.tienda); for (const x of p.productos || []) (publicado[listaDeCat(x.cat) + ':' + x.id] = publicado[listaDeCat(x.cat) + ':' + x.id] || new Set()).add(p.uid); }
    for (const [uid, ciudad, tiendas] of indice) for (const t of tiendas) sumar(uid, ciudad, t);
    const cats = ts.map(categoriaDePalabra), todos = [];
    for (const l of Object.keys(oferta)) for (const prod of (ctx.cats[l] || new Map()).values()) {
      if (prod.eliminado) continue;
      prod.pal = prod.pal || tokens(prod.nombre);
      const x = coincidenTodas(ts, prod.pal, ultimaEscribiendo);
      if (x) todos.push({ l, prod, pts: 3 * x + cats.filter(c => c && listaDeCat(c) === l).length * 0.5 });
    }
    const prods = todos.sort((a, b) => b.pts - a.pts || a.prod.id - b.prod.id);
    const opciones = prods.map(({ l, prod }) => { const pu = publicado[l + ':' + prod.id] || new Set(), o = [...oferta[l].values()], n = o.length;
      return o.map((x, i) => [(pu.has(x.uid) ? 4 : 0) + (x.cerca ? 2 : 0) + puntosActividad(act, x.uid), (i + Number(prod.id)) % n, x]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, 3).map(z => ({ ...z[2], prod })); });
    const fila = []; for (let k = 0; k < 3; k++) for (const o of opciones) if (o[k]) fila.push(o[k]);
    const ini = Math.max(0, Math.floor(num(desde))), tanda = fila.slice(ini, ini + POR_TANDA), uids = [...new Set(tanda.map(x => x.uid))];
    await Promise.all([inhabilitadas(''), precargar(uids)]);
    const vinc = await bd.leerVarios(uids.map(u => 'vinculosRed/' + u));
    await precargar([], vinc.map(x => x && x.vendedor).filter(Boolean));
    const quien = {};
    for (const [i, uid] of uids.entries()) {
      const u = await usuarioRW(uid); if (!esVendedor(u)) continue;
      const pf = vinc[i] && vinc[i].vendedor ? await perfilPorId(vinc[i].vendedor) : null;
      if (pf && pf.activo !== false && !v.bloqueados.includes(pf.id)) quien[uid] = { u, pf, tiendas: (await tiendasDe(uid, u)).filter(t => t.activa && !(pf.tiendasOcultas || []).includes(t.id)).map(t => t.id) };
    }
    const productos = [];
    for (const { uid, t, cat, prod } of tanda) {
      const z = quien[uid]; if (!z || !z.tiendas.includes(t) || !hayStock(ctx, z.u, cat, prod.id)) continue;
      const pv = precioVenta(ctx, z.u, t, cat, prod); if (!pv) continue;
      productos.push({ tienda: t, cat, id: Number(prod.id), nombre: prod.nombre, imagen: fotoDeProducto(prod)[0] || '', ...pv, vendedor: tarjeta(z.pf, v.lugar) });
    }
    return { productos, siguiente: ini + POR_TANDA < fila.length ? ini + POR_TANDA : null };
  }
  ruta('GET', '/buscar/productos', async ({ req, q, fondo }) => productosPublicados(limpio(q.get('q'), 80), q.get('desde'), await miembro(req), fondo, q.get('parcial') === '1'));
  ruta('GET', '/buscar', async ({ req, q, fondo }) => {
    const texto = limpio(q.get('q'), 80), ts = tokens(texto), n = clave(texto);
    if (n.length < 2) return { productos: [], siguienteProductos: null, sociedades: [], publicaciones: [], vendedores: [], siguiente: null };
    const v = await miembro(req), primera = !num(q.get('desde')), parcial = q.get('parcial') === '1';
    const cats = new Set(ts.map(categoriaDePalabra).filter(Boolean));
    const soloNum = texto.replace(/[$.\s]/g, ''), precioBuscado = /^\d{3,9}$/.test(soloNum) ? num(soloNum) : 0;
    const tp = ts.filter(t => !/^\d+$/.test(t)), ultimaEscribiendo = parcial && tp.length && n.split(' ').pop() === tp[tp.length - 1];
    const act = await actividadSemana(), deVenta = p => p.tipo !== 'cliente' && p.tipo !== 'experiencia';
    const l = !ts.length && !precioBuscado ? [] : (await recientes()).filter(p => !deVenta(p) || (act.n.get(p.uid || p.autorId) || 0) > 0).map(p => {
      const palabras = tokens([p.titulo, p.texto, ...(p.productos || []).map(x => x.nombre), ...(p.propios || []).flatMap(x => [x.nombre, ...(x.caracteristicas || [])]), p.combo && p.combo.nombre, p.promocion && p.promocion.nombre].join(' '));
      let pts = 0;
      if (tp.length) { const x = coincidenTodas(tp, palabras, ultimaEscribiendo); if (!x) return { p, pts: 0 }; pts += 3 * x; }
      if (precioBuscado) { const ps = [...(p.productos || []), ...(p.propios || [])].map(x => num(x.precio)).concat(p.combo ? [num(p.combo.precio)] : []).filter(Boolean); if (ps.some(x => Math.abs(x - precioBuscado) <= precioBuscado * 0.1)) pts += 4; }
      if ((p.productos || []).some(x => cats.has(x.cat) || (x.cat === 'belleza_perfume' && cats.has('perfumes')))) pts += 2;
      if (pts > 0 && deVenta(p)) pts += puntosActividad(act, p.uid || p.autorId);
      return { p, pts };
    }).filter(x => x.pts > 0).sort((a, b) => b.pts - a.pts || (a.p.id < b.p.id ? -1 : 1)).map(x => x.p);
    if (v.s && q.get('vivo') !== '1') fondo(anotarInteres(v.s.uid, { texto, peso: 2 }));
    const r = await pagina(l, q.get('desde'), v.lugar, v.bloqueados);
    if (!primera) return r;
    const [prod, socs, activos] = await Promise.all([productosPublicados(texto, 0, v, fondo, parcial), todasLasSociedades(1), vendedoresActivos()]);
    const palabras = n.split(' ');
    const vend = activos.filter(p => { const c = clave(p.nombre + ' ' + p.apellido); return c.includes(n) || palabras.every(w => c.split(' ').some(x => x.startsWith(w) || parecidas(w, x) >= 0.7)); });
    const fs = filtrarSociedades(socs, texto);
    const coincide = p => { const c = clave(p.nombre + ' ' + (p.apellido || '')); return c.includes(n) || palabras.every(w => c.split(' ').some(x => x.startsWith(w) || parecidas(w, x) >= 0.7)); };
    const yaVend = new Set(vend.map(p => p.id));
    const clientes = (await clientesActivos()).filter(p => !yaVend.has(p.id) && !v.bloqueados.includes(p.id) && coincide(p));
    return { ...r, productos: prod.productos, siguienteProductos: prod.siguiente, sociedades: fs.l.slice(0, 5).map(sociedadPublica), faltanNumeros: fs.faltanNumeros, vendedores: vend.slice(0, 6).map(p => tarjeta(p, v.lugar)),
      personas: [...vend, ...clientes].slice(0, 12).map(p => tarjeta(p, v.lugar)) };
  });
  ruta('GET', '/publicacion/:id', async ({ req, p }) => {
    const v = await visitante(req);
    const pub = await pubPorId(p.id);
    if (!pub || pub.estado !== 'activa') falla(404, 'Esta publicación ya no está disponible');
    return { publicacion: await hidratar(pub, v.lugar) };
  });

  const clientesActivos = () => memo.usar('clientesPub', MIN, async () =>
    (await bd.consultar('perfilesPublicos', { donde: { tipo: 'cliente' }, limite: 500 })).map(d => ({ id: d.id, ...d.datos })).filter(p => p.activo !== false && p.nombre));
  const vendedoresActivos = () => memo.usar('vendedores', MIN, async () => {
    const [a, b] = await Promise.all([bd.consultar('perfilesPublicos', { donde: { tipo: 'vendedor', activo: true }, limite: 500 }),
      bd.consultar('perfilesPublicos', { donde: { tipo: 'cliente', rol: 'vendedor', activo: true }, limite: 500 })]);
    return [...a, ...b].map(d => ({ id: d.id, ...d.datos }));
  });
  function productosDeTienda(ctx, u, t) { let n = 0; for (const cat of catsDeTienda(t)) { const m = ctx.cats[listaDeCat(cat)]; if (!m) continue; for (const prod of m.values()) if (!prod.eliminado && hayStock(ctx, u, cat, prod.id) && precioVenta(ctx, u, t, cat, prod)) n++; } return n; }
  const datosVendedores = () => memo.usar('datosVendedores', 10 * MIN, async () => {
    const perfiles = await vendedoresActivos(), porUid = new Map(), dato = k => porUid.get(k) || (porUid.set(k, { perfiles: [], productos: 0, rwPubs: new Set(), ultima: 0, inter: 0, entregados: 0, fallas: 0 }), porUid.get(k));
    for (const x of perfiles) dato(x.uid || x.id).perfiles.push(x);
    const pubs = (await bd.consultar('publicaciones', { donde: { estado: 'activa' }, limite: 1000 })).map(d => alDiaPub({ id: d.id, ...d.datos })).filter(p => p.estado === 'activa' && ['venta', 'combo', 'promocion'].includes(p.tipo));
    const ctx = await contexto();
    for (const p of pubs) {
      const k = p.uid || p.autorId; if (!porUid.has(k)) continue;
      const d = dato(k);
      d.ultima = Math.max(d.ultima, num(p.creadoEn)); d.inter += num(p.meGusta) + num(p.comentarios) + num(p.compartidos);
      d.productos += (p.propios || []).filter(x => propioPublico(x).estado === 'ok').reduce((n, x) => n + (x.servicio ? 5 : 1), 0);
      if (p.autorTipo === 'vendedor') for (const x of p.productos || []) d.rwPubs.add(`${x.cat}:${x.id}`);
    }
    for (const [k, d] of porUid) {
      d.inter += d.perfiles.reduce((n, x) => n + num(x.seguidores), 0);
      const pv = d.perfiles.find(x => x.tipo === 'vendedor');
      if (pv) {
        const u = await usuarioRW(pv.uid); let enTiendas = 0;
        const ts = (await tiendasDe(pv.uid, u)).filter(x => x.activa && !(pv.tiendasOcultas || []).includes(x.id));
        for (const t of ts) enTiendas += productosDeTienda(ctx, u, t.id);
        const enPubs = [...d.rwPubs].filter(r => { const [cat, id] = r.split(':'); const prod = productoDe(ctx, cat, Number(id)); return prod && !prod.eliminado && hayStock(ctx, u, cat, prod.id); }).length;
        d.productos += Math.max(enTiendas, enPubs);
      }
      const uid = d.perfiles[0] && d.perfiles[0].uid;
      if (uid) {
        const cs = (await bd.consultar('consultasRed', { donde: { vendedorUid: uid }, limite: 500 })).map(z => z.datos);
        const ps = (await bd.consultar('pedidosRed', { donde: { vendedorUid: uid }, limite: 500 })).map(z => z.datos);
        const viejo = x => !['entregado', 'descartado', 'no_llego'].includes(x.estado) && Date.now() - num(x.creadoEn) > 7 * 86400000;
        d.entregados = cs.filter(x => x.estado === 'entregado').reduce((n, x) => n + (x.servicio ? Math.max(1, num(x.peso)) : 1), 0) + ps.filter(x => x.entregadoEn).length;
        d.fallas = cs.filter(x => x.estado === 'no_llego' || x.estado === 'anulado' || (x.estado === 'pendiente' && viejo(x))).length + ps.filter(x => x.noLlego || (!x.entregadoEn && !x.vendedorVio && !x.vendedorAprobo && viejo(x))).length;
      }
    }
    return porUid;
  });
  const puntosVendedor = d => {
    const dias = d.ultima ? (Date.now() - d.ultima) / 86400000 : Infinity;
    return 30 * Math.log2(1 + d.productos) + (dias <= 3 ? 25 : dias <= 7 ? 15 : dias <= 30 ? 8 : 0) + 4 * Math.log2(1 + d.inter) + 10 * Math.log2(1 + d.entregados) - Math.min(30, 6 * d.fallas);
  };
  const horarios = () => memo.usar('horarios', 5 * MIN, async () => new Map((await bd.consultar('horariosRed', { limite: 3000 })).map(d => [d.id, d.datos])));
  const horarioDe = async uid => (await horarios()).get(uid) || null;
  const esVentaPub = p => p.tipo !== 'cliente' && p.tipo !== 'experiencia';
  const rubrosDePubs = pubs => { const r = new Set(); for (const p of pubs) { if (p.tienda) r.add(listaDeCat(p.tienda)); for (const y of p.productos || []) if (y.cat) r.add(listaDeCat(y.cat)); for (const y of p.propios || []) { if (y.servicio && y.servicio.categoria) r.add('serv:' + clave(y.servicio.categoria)); for (const t of tokens(y.nombre)) { const c = categoriaDePalabra(t); if (c) r.add(listaDeCat(c)); } } } return r; };
  const inicioSemanaAR = (t = Date.now()) => { const a = horaAR(t), dia = (a.getUTCDay() + 6) % 7; a.setUTCHours(0, 0, 0, 0); return a.getTime() + 3 * 3600e3 - dia * 86400e3; };
  const rankingSemana = () => memo.usar('rankingSemana', 30 * MIN, async () => {
    const ini = inicioSemanaAR(), antes = ini - 7 * 86400e3, esta = new Map(), pasada = new Map();
    const PESO = { pedido: 3, consulta: 3, consulta_match: 0, megusta_pub: 1, comentario: 1, compartio_pub: 2, seguir: 1, megusta_perfil: 1, megusta_catalogo: 1, megusta_tienda: 1, megusta_foto: 1, comentario_perfil: 2 };
    for (const d of await bd.consultar('notificacionesRed', { limite: 3000 })) {
      const x = d.datos, k = PESO[x.accion] || 0, t = num(x.creadoEn); if (!k || x.anulada) continue;
      const m = t >= ini ? esta : t >= antes ? pasada : null; if (m) m.set(x.uid, (m.get(x.uid) || 0) + k);
    }
    return { esta, pasada };
  });
  async function vendedoresConVenta(v) {
    const pubs = (await recientes()).filter(p => esVentaPub(p) && !(v && v.bloqueados.includes(p.autorId)));
    const g = new Map();
    for (const p of pubs) {
      const x = g.get(p.uid) || { uid: p.uid, autorId: p.autorId, pubs: [], productos: [] };
      x.pubs.push(p);
      const items = p.propios ? p.propios.map(y => ({ nombre: y.nombre, imagen: (y.fotos || [])[0] || '', precio: num(y.precio), pub: p.id })) : (p.productos || []).map(y => ({ nombre: y.nombre, imagen: y.imagen || '', precio: num(y.precio), pub: p.id }));
      for (const y of items) if (y.imagen && x.productos.length < 8) x.productos.push(y);
      g.set(p.uid, x);
    }
    return [...g.values()].filter(x => x.productos.length);
  }
  async function cerradoPara(uid, sUid) {
    if (!uid || uid === sUid) return null;
    const h = await horarioDe(uid);
    return abiertoAhora(h) ? null : h;
  }
  function fallaCerrado(pf, h) {
    const n = primerNombre(pf.nombre) || 'Este vendedor', f = h.vacaciones && h.vacaciones.desde <= diaAR() && diaAR() <= h.vacaciones.hasta;
    const cerroHoy = h.manual && num(h.manual.hasta) > Date.now() && h.manual.estado === 'cerrado';
    const msg = f ? `${n} está de vacaciones hasta el ${h.vacaciones.hasta.split('-').reverse().slice(0, 2).join('/')}.` : cerroHoy ? `${n} cerró por hoy.` : `${n} está disponible ${textoHorario(h)}.`;
    falla(409, msg, { cerrado: true, horario: textoHorario(h), vacaciones: !!f, vendedor: pf.id, nombre: limpio(`${pf.nombre || ''} ${pf.apellido || ''}`, 80) });
  }
  ruta('GET', '/horario', async ({ req }) => {
    const s = await sesion(req), h = await bd.leer('horariosRed/' + s.uid);
    return { horario: h && !h.pendiente ? h : null, configurado: !!(h && !h.pendiente), abierto: abiertoAhora(h), texto: textoHorario(h), hoy: diaAR() };
  });
  ruta('PUT', '/horario', async ({ req }) => {
    const s = await sesion(req), b = await cuerpo(req);
    await limitar(s.uid, 'horario', 60);
    const HH = /^([01]\d|2[0-3]):[0-5]\d$/, FEC = /^\d{4}-\d{2}-\d{2}$/;
    const franjas = (l, campo) => { const r = (Array.isArray(l) ? l : []).slice(0, 2).map(x => ({ d: String(x && x.d || ''), h: String(x && x.h || '') }));
      for (const x of r) if (!HH.test(x.d) || !HH.test(x.h) || minutos(x.h) <= minutos(x.d)) falla(400, 'Revisá los horarios: "desde" tiene que ser antes que "hasta".', { campo });
      return r; };
    const siempre = b.siempre === true;
    const dias = [...new Set((Array.isArray(b.dias) ? b.dias : []).map(Number).filter(d => Number.isInteger(d) && d >= 0 && d <= 6))];
    const h = { siempre, dias: siempre ? [] : dias, franjas: siempre ? [] : franjas(b.franjas, 'franjas'), sabado: !siempre && dias.includes(6) && Array.isArray(b.sabado) && b.sabado.length ? franjas(b.sabado, 'sabado') : null, actualizado: Date.now() };
    if (!siempre && !h.dias.length) falla(400, 'Elegí al menos un día', { campo: 'dias' });
    if (!siempre && !h.franjas.length && !(h.dias.length === 1 && h.sabado)) falla(400, 'Elegí el horario de mañana, de tarde o los dos', { campo: 'franjas' });
    const va = b.vacaciones;
    if (va && (va.desde || va.hasta)) {
      if (!FEC.test(va.desde || '') || !FEC.test(va.hasta || '') || va.hasta < va.desde) falla(400, 'Revisá las fechas de vacaciones', { campo: 'vacaciones' });
      if (va.hasta < diaAR()) falla(400, 'Las vacaciones ya terminaron: elegí fechas de hoy en adelante', { campo: 'vacaciones' });
      h.vacaciones = { desde: va.desde, hasta: va.hasta };
    } else h.vacaciones = null;
    h.manual = b.manual === 'abierto' || b.manual === 'cerrado' ? { estado: b.manual, hasta: finDelDiaAR() } : null;
    await bd.guardar('horariosRed/' + s.uid, { ...h, pendiente: false });
    memo.borrar('horarios'); memo.borrar('faltaHorario:' + s.uid);
    const l = await bd.consultar('notificacionesRed', { donde: { uid: s.uid, accion: 'config_horario' }, limite: 20 });
    await Promise.all(l.map(d => bd.guardar('notificacionesRed/' + d.id, { anulada: true, leida: true })));
    return { horario: h, configurado: true, abierto: abiertoAhora(h), texto: textoHorario(h) };
  });
  const faltaHorario = uid => memo.usar('faltaHorario:' + uid, 5 * MIN, async () => {
    const h = await bd.leer('horariosRed/' + uid);
    if (h) return !!h.pendiente;
    return (await recientes()).some(p => p.uid === uid && esVentaPub(p));
  });
  ruta('GET', '/vendedores/similares', async ({ req, q }) => {
    const v = await miembro(req), pf = await perfilPorId(q.get('de'));
    if (!pf) falla(404, 'No encontramos este vendedor');
    const todos = await vendedoresConVenta(v), mio = todos.find(x => x.uid === pf.uid);
    const rubros = rubrosDePubs(mio ? mio.pubs : (await recientes()).filter(p => p.uid === pf.uid && esVentaPub(p)));
    const rk = await rankingSemana(), l = [];
    for (const x of todos) {
      if (x.uid === pf.uid || x.uid === v.s.uid || !abiertoAhora(await horarioDe(x.uid))) continue;
      const r = rubrosDePubs(x.pubs); if (![...r].some(k => rubros.has(k))) continue;
      const a = await perfilPorId(x.autorId); if (!a || v.bloqueados.includes(a.id)) continue;
      const cerca = !!(v.lugar && v.lugar.ciudadClave && v.lugar.ciudadClave === a.ciudadClave);
      l.push({ pts: (cerca ? 100 : 0) + (rk.esta.get(x.uid) || 0) + (rk.pasada.get(x.uid) || 0) / 10, item: { vendedor: tarjeta(a, v.lugar), productos: x.productos } });
    }
    return { vendedores: l.sort((a, b) => b.pts - a.pts).slice(0, 6).map(x => x.item) };
  });
  ruta('GET', '/vendedores/disponibles', async ({ req }) => {
    const v = await visitante(req), rk = await rankingSemana(), l = [];
    for (const x of await vendedoresConVenta(v)) {
      if ((v.s && x.uid === v.s.uid) || !abiertoAhora(await horarioDe(x.uid))) continue;
      const a = await perfilPorId(x.autorId); if (!a || (v.bloqueados || []).includes(a.id)) continue;
      const e = rk.esta.get(x.uid) || 0, p = rk.pasada.get(x.uid) || 0;
      l.push({ orden: [e > 0 ? 1 : 0, e, p, x.pubs.length], item: { vendedor: tarjeta(a, v.lugar), productos: x.productos.slice(0, 3) } });
    }
    l.sort((a, b) => { for (let i = 0; i < 4; i++) if (a.orden[i] !== b.orden[i]) return b.orden[i] - a.orden[i]; return 0; });
    return { vendedores: l.slice(0, 12).map(x => x.item) };
  });
  ruta('GET', '/vendedores', async ({ req, q }) => {
    const v = await miembro(req), rango = String(q.get('km') || '');
    conUbicacion(v, req);
    const datos = await datosVendedores(), salida = [];
    const max = rango === 'ciudad' ? 0 : /^\d+$/.test(rango) ? Math.min(2000, Math.max(1, num(rango))) : null;
    if (rango === 'ciudad' && (!v.lugar || !v.lugar.ciudadClave)) return { vendedores: [], ubicado: false, falta: 'ciudad' };
    for (const [k, d] of datos) {
      const yoUid = v.s && v.s.uid;
      if ((yoUid && (k === yoUid || d.perfiles.some(x => x.uid === yoUid))) || d.productos <= 0) continue;
      const pf = d.perfiles.find(x => x.tipo === 'vendedor') || d.perfiles[0];
      if (!pf || v.bloqueados.includes(pf.id)) continue;
      const misma = !!(v.lugar && v.lugar.ciudadClave && pf.ciudadClave === v.lugar.ciudadClave), dist = v.lugar ? km(v.lugar, pf) : null;
      if (rango === 'ciudad' && !misma) continue;
      if (max && !misma && !(dist !== null && dist <= max)) continue;
      const franja = !v.lugar ? 5 : misma ? 0 : dist !== null ? (dist <= 25 ? 1 : dist <= 100 ? 2 : dist <= 300 ? 3 : dist <= 1000 ? 4 : 5) : clave(pf.provincia) === clave(v.lugar.provincia) ? 3 : 5;
      salida.push({ franja, pts: puntosVendedor(d), pf, productos: d.productos });
    }
    salida.sort((a, b) => a.franja - b.franja || b.pts - a.pts || (a.pf.id < b.pf.id ? -1 : 1));
    return { vendedores: salida.slice(0, 60).map(x => ({ ...tarjeta(x.pf, v.lugar), productos: x.productos })), ubicado: !!(v.lugar && v.lugar.ciudadClave) };
  });

  ruta('GET', '/perfil/:id', async ({ req, p }) => {
    const v = await visitante(req);
    let pf = await perfilPorId(p.id);
    if (!pf || pf.activo === false && pf.tipo === 'cliente') falla(404, 'No encontramos este perfil');
    if (pf.tipo === 'vendedor') pf = await perfilAlDia(pf, await usuarioRW(pf.uid));
    const [mg, sg] = await Promise.all([meGustaDePerfil(v, pf), datosDeSeguir(v, pf)]);
    const r = { perfil: tarjeta(pf, v.lugar), bloqueado: v.bloqueados.includes(pf.id), meGusta: mg, seguir: sg,
      favorito: !!(v.s && await bd.leer(`favoritosRed/${v.s.uid}_${pf.id}`)), comentarios: Math.max(0, num(pf.comentariosPerfil)),
      colores: (await esteticaVisible(pf)).colores || null };
    if (pf.tipo === 'vendedor') { const u = await usuarioRW(pf.uid), duena = !!(v.s && v.s.uid === pf.uid), oc = pf.tiendasOcultas || []; r.tiendas = (await tiendasDe(pf.uid, u)).filter(x => duena || !oc.includes(x.id)).map(x => { const pr = promoDe(u, x.id, x.id); return { ...x, oculta: oc.includes(x.id), promocion: pr ? (limpio(pr.nombre, 60) || 'Promoción') : null }; }); }
    return r;
  });
  ruta('GET', '/perfil/:id/publicaciones', async ({ req, p, q }) => {
    const pf = await perfilPorId(p.id);
    if (!pf) falla(404, 'No encontramos este perfil');
    const v = await miembro(req);
    const propio = !!(v.s && v.s.uid === pf.uid);
    let l = (await bd.consultar('publicaciones', { donde: { autorId: p.id }, limite: 300 })).map(d => alDiaPub({ id: d.id, ...d.datos }))
      .filter(x => x.estado === 'activa' || (propio && ['pausada', 'revision', 'finalizada'].includes(x.estado)));
    l = l.sort((a, b) => (q.get('orden') === 'antiguas' ? (a.id < b.id ? 1 : -1) : (a.id < b.id ? -1 : 1)));
    return pagina(l, q.get('desde'), v.lugar, [], Math.min(30, Math.max(1, num(q.get('n')) || 10)));
  });
  ruta('GET', '/perfil/:id/opiniones', async ({ req, p }) => {
    await miembro(req);
    const l = await bd.consultar('calificaciones', { donde: { vendedorPerfil: p.id }, limite: 50 });
    return { opiniones: l.map(d => ({ estrellas: d.datos.estrellas, comentario: d.datos.comentario || '', cliente: d.datos.clienteNombre, creadoEn: d.datos.creadoEn })) };
  });

  function avisoTienda(pf, enSociedad) {
    const quien = pf.genero === 'vendedora' ? 'de la vendedora' : pf.genero === 'vendedor' ? 'del vendedor' : 'de ' + (pf.nombre || 'este miembro');
    return `La tienda ${quien} está en actualización. Volvé más tarde${enSociedad ? ' o podés visitar la tienda de otro miembro de la sociedad' : ''}.`;
  }
  async function tiendaAbierta(pf, t) {
    if (!pf || pf.tipo !== 'vendedor') falla(404, 'No encontramos esta tienda');
    const u = await usuarioRW(pf.uid);
    const tienda = (await tiendasDe(pf.uid, u)).find(x => x.id === t);
    if (!tienda || !tienda.activa) falla(409, avisoTienda(pf), { enActualizacion: true });
    return { u, tienda };
  }
  ruta('GET', '/perfil/:id/tienda/:t', async ({ req, p, q }) => {
    const v = await visitante(req);
    const pf = await perfilPorId(p.id);
    const { u, tienda } = await tiendaAbierta(pf, p.t);
    if ((pf.tiendasOcultas || []).includes(p.t) && !(v.s && v.s.uid === pf.uid)) falla(404, 'Esta tienda no está disponible por ahora');
    const ctx = await contexto();
    const texto = limpio(q.get('q') || '', 80), busca = !!clave(texto);
    const l = [];
    for (const cat of catsDeTienda(p.t)) {
      const m = ctx.cats[listaDeCat(cat)];
      if (!m) continue;
      for (const prod of m.values()) {
        if (prod.eliminado || !hayStock(ctx, u, cat, prod.id)) continue;
        const puntos = busca ? puntajeBusqueda(prod, opcionesDe(ctx, cat, prod), texto) : 1;
        if (!puntos) continue;
        const pv = precioVenta(ctx, u, p.t, cat, prod);
        if (pv) l.push({ cat, id: prod.id, nombre: prod.nombre, imagen: prod.imagen, ...pv, estado: 'ok', puntos });
      }
    }
    if (!l.length && !busca) falla(409, avisoTienda(pf), { enActualizacion: true });
    if (busca) l.sort((a, b) => b.puntos - a.puntos);
    const ini = num(q.get('desde'));
    const salida = { tienda, productos: l.slice(ini, ini + 24).map(({ puntos, ...x }) => x), total: l.length, siguiente: ini + 24 < l.length ? ini + 24 : null };
    if (busca) salida.sugerencias = [...new Set(l.slice(0, 12).map(x => x.nombre))].slice(0, 5);
    if (!ini) { salida.colores = coloresDeTienda(u, p.t); salida.meGusta = await meGustaDeTienda(v, pf, p.t); salida.seguir = await datosDeSeguir(v, pf); salida.sexo = sexoDe((await datosClienteRed(pf.uid)).c, u); }
    return salida;
  });
  function puntajeBusqueda(prod, op, texto) {
    const qs = clave(texto).split(' ').filter(Boolean).slice(0, 8);
    if (!qs.length) return 1;
    const nombre = clave(prod.nombre), resto = clave([...[].concat(prod.caracteristicas || []), prod.subcategoria, prod.info].filter(Boolean).join(' '));
    const pn = nombre.split(' '), pr = resto.split(' ').filter(Boolean);
    const valores = [...op.talles, ...Object.values(op.molderia || {}).flat(), ...op.variantes, ...op.colores, ...op.lineas.flatMap(z => z.opciones)].map(z => clave(String(z)));
    let total = 0;
    for (const w of qs) {
      let s = 0;
      if (/^\d+$/.test(w)) s = valores.some(x => x === w || x.split(' ').includes(w)) ? 3 : pn.includes(w) ? 3 : pr.includes(w) ? 1 : 0;
      else if (w.length < 2) s = pn.some(x => x.startsWith(w)) ? 1 : 0;
      else if (pn.some(x => x === w)) s = 4;
      else if (pn.some(x => x.startsWith(w))) s = 3;
      else if (w.length > 3 && pn.some(x => parecidas(w, x))) s = 2;
      else if (pr.some(x => x.startsWith(w) || (w.length > 3 && parecidas(w, x)))) s = 1;
      else if (w.length > 2 && nombre.includes(w)) s = 1;
      if (!s) return 0;
      total += s;
    }
    return total + (nombre.startsWith(qs[0]) ? 2 : 0);
  }
  function coloresDeTienda(u, t) {
    const hex = c => (/^#[0-9a-f]{6}$/i.test(String(c || '').trim()) ? String(c).trim().toUpperCase() : '');
    const cfg = (u.configTiendaAll && u.configTiendaAll[t]) || {}, extra = (u.coloresExtraTienda && u.coloresExtraTienda[t]) || {};
    const c = { principal: hex(cfg.colorTienda) || hex(u.coloresTiendaPorCat && u.coloresTiendaPorCat[t]), fondo: hex(extra.colorFondo), contorno: hex(extra.colorContorno), nombre: hex(extra.colorNombre), precio: hex(extra.colorPrecio) };
    return Object.values(c).some(Boolean) ? c : null;
  }

  const huella = s => { let x = 2166136261; for (const ch of String(s)) { x ^= ch.codePointAt(0); x = Math.imul(x, 16777619); } return (x >>> 0).toString(36); };
  const objetoTienda = (pf, t) => `t_${pf.id}_${t}`;
  const objetoFoto = pf => (pf.foto ? `f_${pf.id}_${huella(pf.foto)}` : '');
  const objetoPerfil = pf => `perfil_${pf.id}`;
  async function meGustaDePerfil(v, pf) {
    const objs = [objetoPerfil(pf), objetoFoto(pf)].filter(Boolean), quien = await perfilDeVisitante(v);
    const [cuentas, mios] = await Promise.all([bd.leerVarios(objs.map(o => 'contadoresRed/' + o)), quien ? bd.leerVarios(objs.map(o => `meGustaObjRed/${o}_${quien}`)) : objs.map(() => null)]);
    const r = { perfil: { total: Math.max(0, num(cuentas[0] && cuentas[0].total)), mio: !!mios[0] } };
    if (objs[1]) r.foto = { total: Math.max(0, num(cuentas[1] && cuentas[1].total)), mio: !!mios[1], objeto: objs[1] };
    r.perfil.objeto = objs[0];
    try {
      const vin = pf.uid ? await vinculo(pf.uid) : {}, ids = [...new Set([pf.id, vin.cliente, vin.vendedor].filter(Boolean))];
      const vend = vin.vendedor ? await perfilPorId(vin.vendedor) : null;
      const tiendas = vend ? (await tiendasDe(vend.uid, await usuarioRW(vend.uid))).filter(x => !(vend.tiendasOcultas || []).includes(x.id)).map(x => `t_${vend.id}_${x.id}`) : [];
      const otros = [...ids.filter(x => x !== pf.id).map(x => 'perfil_' + x), ...tiendas];
      const extra = otros.length ? await bd.leerVarios(otros.map(o => 'contadoresRed/' + o)) : [];
      r.marca = r.perfil.total + extra.reduce((n, c) => n + Math.max(0, num(c && c.total)), 0);
    } catch (_) { r.marca = r.perfil.total; }
    return r;
  }
  async function datosDeSeguir(v, pf) {
    const mios = v.s ? [v.c && v.c.perfilId, (await vinculo(v.s.uid)).vendedor].filter(Boolean) : [];
    const sigo = mios.length && !mios.includes(pf.id) ? (await bd.leerVarios(mios.map(m => `seguidoresRed/${m}_${pf.id}`))).some(Boolean) : false;
    return { seguidores: Math.max(0, num(pf.seguidores)), siguiendo: Math.max(0, num(pf.siguiendo)), sigo, mio: mios.includes(pf.id) };
  }
  async function perfilDeVisitante(v) { if (!v.s) return ''; if (v.c) return v.c.perfilId; return (await vinculo(v.s.uid)).vendedor || ''; }
  async function meGustaDeTienda(v, pf, t) {
    const objs = [objetoTienda(pf, t), objetoFoto(pf)].filter(Boolean), quien = await perfilDeVisitante(v);
    const [cuentas, mios] = await Promise.all([bd.leerVarios(objs.map(o => 'contadoresRed/' + o)), quien ? bd.leerVarios(objs.map(o => `meGustaObjRed/${o}_${quien}`)) : objs.map(() => null)]);
    const r = { tienda: { total: Math.max(0, num(cuentas[0] && cuentas[0].total)), mio: !!mios[0] } };
    if (objs[1]) r.foto = { total: Math.max(0, num(cuentas[1] && cuentas[1].total)), mio: !!mios[1] };
    return r;
  }
  ruta('POST', '/perfil/:id/megusta', async ({ req, p }) => {
    const v = await miembro(req), b = await cuerpo(req), pf = await perfilPorId(p.id);
    if (!pf || (pf.tipo !== 'vendedor' && b.que === 'tienda')) falla(404, 'No encontramos este perfil');
    let objeto;
    if (b.que === 'foto') { objeto = objetoFoto(pf); if (!objeto) falla(400, 'Este perfil no tiene foto'); }
    else if (b.que === 'perfil' || b.que === 'catalogo') objeto = objetoPerfil(pf);
    else if (b.que === 'tienda') { const { tienda } = await tiendaAbierta(pf, limpio(b.tienda, 60)); objeto = objetoTienda(pf, tienda.id); }
    else falla(400, 'Elegí qué te gusta');
    const quien = await perfilQueActua(v, null);
    if (pf.uid === v.s.uid) falla(400, 'Es tu propio perfil');
    await limitar(v.s.uid, 'megusta', 300);
    const r = `meGustaObjRed/${objeto}_${quien}`;
    let me;
    if (await bd.crear(r, { objeto, perfil: quien, uid: v.s.uid, creadoEn: Date.now() })) { await bd.sumar('contadoresRed/' + objeto, { total: 1 }); me = true; }
    else { await bd.borrar(r); await bd.sumar('contadoresRed/' + objeto, { total: -1 }); me = false; }
    const accion = b.que === 'foto' ? 'megusta_foto' : b.que === 'tienda' ? 'megusta_tienda' : b.que === 'catalogo' ? 'megusta_catalogo' : 'megusta_perfil';
    if (me) {
      const t = b.que === 'tienda' ? (await tiendasDe(pf.uid, await usuarioRW(pf.uid))).find(x => x.id === limpio(b.tienda, 60)) : null;
      await Promise.all([sumarAfinidad(v.s.uid, pf.id, 2), avisar(pf.uid, quien, accion, t ? { tienda: t.id, tiendaNombre: t.nombre, vendedor: pf.id, objeto } : { vendedor: pf.id, objeto }, objeto), rehecho(pf.uid, quien, 'quito_megusta', objeto)]);
    } else {
      const tid = b.que === 'tienda' ? limpio(b.tienda, 60) : '';
      await anularAvisos(pf.uid, quien, [accion], x => x.objeto ? x.objeto === objeto : (!tid || x.tienda === tid), accion + '_' + objeto);
      await avisarDeshecho(pf.uid, quien, 'quito_megusta', { vendedor: pf.id, objeto }, objeto);
    }
    const c = await bd.leer('contadoresRed/' + objeto);
    return { meGusta: me, total: Math.max(0, num(c && c.total)) };
  });
  ruta('GET', '/producto', async ({ req, q, fondo }) => {
    const { s } = await visitante(req);
    const pf = await perfilPorId(q.get('vendedor'));
    const { u } = await tiendaAbierta(pf, q.get('tienda'));
    { const h = await cerradoPara(pf.uid, s && s.uid); if (h) fallaCerrado(pf, h); }
    const ctx = await contexto(), cat = q.get('cat');
    if (!catsDeTienda(q.get('tienda')).includes(cat)) falla(404, 'Este producto no pertenece a la tienda');
    const prod = productoDe(ctx, cat, q.get('id'));
    if (!prod || prod.eliminado || !hayStock(ctx, u, cat, q.get('id'))) falla(409, 'Este producto está sin stock', { sinStock: true });
    const pv = precioVenta(ctx, u, q.get('tienda'), cat, prod);
    if (!pv) falla(409, avisoTienda(pf), { enActualizacion: true });
    if (s) fondo(anotarInteres(s.uid, { texto: prod.nombre, cat, precio: pv.precio, peso: 1 }));
    const pub = await pubPorId(q.get('pub'));
    if (pub && pub.autorId === pf.id && (pub.productos || []).some(x => x.cat === cat && String(x.id) === String(q.get('id'))) && s) fondo(sumarInteraccion(pub, s.uid, 'ver', 1));
    return { producto: detalle(ctx, u, q.get('tienda'), cat, prod, pv) };
  });
  function detalle(ctx, u, tienda, cat, prod, pv) {
    const op = opcionesDe(ctx, cat, prod);
    const preciosOpcion = {};
    const probar = (k, sel) => { const x = precioVenta(ctx, u, tienda, cat, prod, sel); if (x && x.precio !== pv.precio) preciosOpcion[k] = x; };
    op.talles.forEach(t => probar(t, { talle: t }));
    op.variantes.forEach(t => probar(t, { variante: t }));
    op.colores.forEach(t => probar(t, { color: t }));
    op.lineas.forEach(l => l.opciones.forEach(o => probar(l.nombre + ': ' + o, { lineas: [l.nombre + ': ' + o] })));
    return { cat, id: prod.id, tienda, nombre: prod.nombre, imagenes: fotoDeProducto(prod), caracteristicas: (prod.caracteristicas || []).slice(0, 8),
      info: prod.info || '', momento: prod.momento || '', ...pv, opciones: op, preciosOpcion };
  }
  ruta('GET', '/combo/:pub', async ({ req, p, fondo }) => {
    const { s } = await visitante(req);
    const pub = await pubPorId(p.pub);
    if (!pub || pub.tipo !== 'combo' || pub.estado !== 'activa') falla(404, 'Este combo ya no está disponible');
    const h = await hidratar(pub);
    const pf = await perfilPorId(pub.autorId);
    if (pf) { const h = await cerradoPara(pf.uid, s && s.uid); if (h) fallaCerrado(pf, h); }
    const actualizacion = h.combo.estado === 'sin_stock';
    if (!actualizacion && h.combo.estado !== 'ok') falla(409, avisoTienda(pf), { enActualizacion: true });
    const ctx = await contexto(), u = await usuarioRW(pub.uid);
    if (s) fondo(sumarInteraccion(pub, s.uid, 'ver', 1));
    if (s) fondo(anotarInteres(s.uid, { texto: pub.productos.map(x => x.nombre).join(' '), cat: pub.productos[0].cat, peso: 1 }));
    const lista = actualizacion ? h.productos : pub.productos;
    const productos = lista.map(c => {
      const prod = productoDe(ctx, c.cat, c.id);
      if (!prod || prod.eliminado || (actualizacion && c.estado === 'sin_stock')) return { cat: c.cat, id: c.id, nombre: c.nombre || 'Producto', imagenes: c.imagen ? [c.imagen] : [], caracteristicas: [], precio: 0, antes: 0, opciones: { talles: [], lineas: [], variantes: [], colores: [] }, preciosOpcion: {}, sinStock: true };
      return detalle(ctx, u, pub.tienda, c.cat, prod, precioVenta(ctx, u, pub.tienda, c.cat, prod));
    });
    return { combo: h.combo, productos, actualizacion };
  });

  async function todasLasSociedades(maxAltas = 6) {
    let pendientes = false;
    const armar = async () => {
      const docs = (await bd.consultar('sociedades', { limite: 300 })).filter(d => ['abierta', 'pagada'].includes(d.datos.estado));
      const uids = [...new Set(docs.flatMap(d => (d.datos.miembros || []).filter(m => m.estado === 'aceptado').map(m => m.uid)))].filter(Boolean);
      const fichas = {};
      await Promise.all([contexto(), inhabilitadas(''), precargar(uids)]);
      const vinculos = await bd.leerVarios(uids.map(u => 'vinculosRed/' + u));
      const perfiles = await bd.leerVarios(uids.map((u, i) => 'perfilesPublicos/' + ((vinculos[i] || {}).vendedor || 'ninguno')));
      let altas = 0;
      for (let i = 0; i < uids.length; i++) {
        const uid = uids[i], u = await usuarioRW(uid);
        if (!esVendedor(u)) continue;
        let pf = perfiles[i] && { id: vinculos[i].vendedor, ...perfiles[i] };
        if (!pf) { if (altas++ >= maxAltas) continue; pf = await perfilVendedor(uid, u); }
        fichas[uid] = { ...tarjeta(pf), tiendas: await tiendasDe(uid, u), tels: [u.whatsappRevendedor, u.telefono].map(soloNumero).filter(Boolean) };
      }
      if (altas > maxAltas) pendientes = true;
      return docs.map(({ datos: s }) => {
        const integrantes = (s.miembros || []).filter(m => m.estado === 'aceptado' && fichas[m.uid]).map(m => {
          const { tiendas, tels, ...f } = fichas[m.uid];
          const activas = tiendas.filter(t => t.activa);
          const suya = activas.find(t => t.id === s.categoria || t.id.startsWith(s.categoria + '_')) || activas[0];
          return { ...f, creador: m.rol === 'creador', tienda: suya ? suya.id : null,
            aviso: suya ? undefined : avisoTienda({ nombre: f.nombre, genero: f.genero }, true) };
        });
        return { nombre: s.nombreSociedad || `${nombreCat(s.categoria)} · ${s.ciudadLabel || s.ciudad}`, ciudad: s.ciudadLabel || s.ciudad,
          categoria: s.categoria, categoriaNombre: nombreCat(s.categoria), creadoEn: num(s.creadoEn), integrantes,
          tels: (s.miembros || []).filter(m => m.estado === 'aceptado' && fichas[m.uid]).flatMap(m => fichas[m.uid].tels) };
      }).filter(s => s.integrantes.length).sort((a, b) => b.creadoEn - a.creadoEn);
    };
    const l = await memo.usar('sociedades', 3 * MIN, armar);
    if (pendientes) memo.borrar('sociedades');
    return l;
  }
  function soloNumero(v) { const w = whatsappAR(v); return w ? w.slice(-10) : String(v || '').replace(/\D/g, '').replace(/^(549|54|0)/, ''); }
  const MIN_CELULAR = 8;
  function filtrarSociedades(l, texto) {
    const t = limpio(texto, 80); if (!t) return { l };
    const esNumero = /^[\d\s()+.-]+$/.test(t), digitos = esNumero ? soloNumero(t) : '';
    const n = clave(t), palabras = n.split(' ').filter(Boolean);
    const puntos = s => {
      if (digitos.length >= MIN_CELULAR && s.tels.some(x => x.includes(digitos))) return 5;
      let mejor = 0;
      for (const campo of [s.nombre, ...s.integrantes.map(i => i.nombre + ' ' + i.apellido)].map(clave)) {
        if (campo === n) return 4;
        if (campo.startsWith(n)) mejor = Math.max(mejor, 3); else if (n.length > 1 && campo.includes(n)) mejor = Math.max(mejor, 2);
        else if (palabras.length && palabras.every(w => campo.split(' ').some(c => c.startsWith(w) || (w.length > 2 && c.includes(w)) || (!esNumero && parecidas(w, c) >= 0.7)))) mejor = Math.max(mejor, 1);
      }
      return mejor;
    };
    const r = l.map(s => [puntos(s), s]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
    return { l: r, ...(esNumero && !r.length && digitos.length > 2 && digitos.length < MIN_CELULAR ? { faltanNumeros: true } : {}) };
  }
  const sociedadPublica = ({ tels, ...s }) => s;
  ruta('GET', '/sociedades', async ({ req, q }) => {
    await miembro(req);
    const { l, ...mas } = filtrarSociedades(await todasLasSociedades(), q.get('q'));
    return { sociedades: l.slice(0, 100).map(sociedadPublica), ...mas };
  });

  const CAMPOS = { nombre: 40, apellido: 40, direccion: 120, direccionAlternativa: 120, codigoPostal: 10 };
  async function leerDatosCliente(b, antes = {}) {
    const r = Object();
    for (const [k, max] of Object.entries(CAMPOS)) if (b[k] !== undefined) r[k] = limpio(b[k], max).replace(/\n/g, ' ');
    if (b.whatsapp !== undefined) {
      r.whatsapp = whatsappAR(b.whatsapp);
      if (!r.whatsapp) falla(400, 'Revisá el WhatsApp: código de área y número, sin 0 ni 15 (ejemplo: 291 4991124)', { campo: 'whatsapp' });
    }
    if (['ciudad', 'provincia', 'direccion'].some(k => b[k] !== undefined && b[k] !== antes[k])) {
      const t = k => limpio(b[k] !== undefined ? b[k] : antes[k], k === 'direccion' ? 120 : 60);
      Object.assign(r, { ciudad: '', provincia: t('provincia'), ciudadClave: '', lat: null, lon: null }, await ubicarDomicilio(t('direccion'), t('ciudad'), t('provincia')));
    }
    for (const k of ['nombre', 'apellido']) if (r[k] !== undefined && r[k].length < 2) falla(400, `Completá tu ${k}`, { campo: k });
    if (b.rol !== undefined) r.rol = b.rol === 'vendedor' ? 'vendedor' : 'cliente';
    if (b.sexo !== undefined) r.sexo = ['Hombre', 'Mujer'].includes(b.sexo) ? b.sexo : '';
    if (b.uso !== undefined) { r.uso = usoValido(b.uso) || 'vendedor'; r.rol = r.uso === 'cliente' ? 'cliente' : 'vendedor'; }
    return r;
  }
  async function publicarFichaCliente(id, uid, c) {
    await bd.guardar('perfilesPublicos/' + id, { tipo: 'cliente', uid, nombre: c.nombre, apellido: c.apellido, foto: fotoCliente(c, await usuarioRW(uid)), ciudad: c.ciudad || '',
      provincia: c.provincia || '', ciudadClave: c.ciudadClave || '', rol: c.rol === 'vendedor' ? 'vendedor' : 'cliente', activo: true });
    memo.borrar('p:' + id);
  }
  async function verCuenta(s, c) {
    const u = await usuarioRW(s.uid);
    const { bloqueados, ...datos } = c || {};
    const datosVendedor = (!c && esVendedor(u)) ? {
      nombre: u.nombre || '', apellido: u.apellido || '', whatsapp: u.whatsappRevendedor || u.telefono || '',
      direccion: u.direccion || '', provincia: u.provincia || '', ciudad: u.ciudad || '',
    } : null;
    const foto = c ? fotoCliente(c, u) : '';
    if (c && c.perfilId) {
      const fp = await perfilPorId(c.perfilId);
      if (fp && (fp.foto || '') !== foto) { await bd.guardar('perfilesPublicos/' + c.perfilId, { foto }); memo.borrar('p:' + c.perfilId); }
    }
    let tiendas = null;
    if (c && esVendedor(u)) {
      const pf = await perfilVendedor(s.uid, u);
      const lt = await tiendasDe(s.uid, u), vistas = { ...(pf.tiendasVistas || {}) }, nuevas = lt.filter(x => !vistas[x.id]);
      if (nuevas.length) { const ah = Date.now(); nuevas.forEach(x => { vistas[x.id] = ah; }); await bd.guardar('perfilesPublicos/' + pf.id, { tiendasVistas: vistas }); memo.borrar('p:' + pf.id); }
      const ordenT = (a, b) => Number(a.oculta) - Number(b.oculta) || num(vistas[a.id]) - num(vistas[b.id]) || a.nombre.localeCompare(b.nombre, 'es');
      tiendas = { vendedor: pf.id, foto: pf.foto || '', lista: lt.map(x => { const pr = promoDe(u, x.id, x.id); return { ...x, oculta: (pf.tiendasOcultas || []).includes(x.id), promocion: pr ? (limpio(pr.nombre, 60) || 'Promoción') : null }; }).sort(ordenT) };
    }
    return { cuenta: c ? { ...datos, foto, fotoDeRevendeWays: !c.foto && !!foto, sexo: sexoDe(c, u), uid: undefined, lat: undefined, lon: undefined, ciudadClave: undefined, email: s.email, bloqueados: (bloqueados || []).length } : null,
      faltan: c ? faltantes(c) : [], esVendedor: esVendedor(u), perfilVendedor: esVendedor(u) ? (tiendas ? tiendas.vendedor : (await vinculo(s.uid)).vendedor || null) : null,
      datosVendedor, tiendas };
  }
  const fotoRevendeWays = u => (esVendedor(u) && /^https:\/\//.test(u.fotoPerfil || '') ? u.fotoPerfil : '');
  const sexoDe = (c, u) => (c && ['Hombre', 'Mujer'].includes(c.sexo) ? c.sexo : u && ['Hombre', 'Mujer'].includes(u.sexo) ? u.sexo : '');
  const fotoCliente = (c, u) => (c && c.foto) || fotoRevendeWays(u);
  ruta('GET', '/cuenta', async ({ req }) => { const s = await sesion(req); return verCuenta(s, (await datosClienteRed(s.uid)).c); });
  ruta('POST', '/cuenta', async ({ req, fondo }) => {
    const s = await sesion(req), b = await cuerpo(req);
    const ya = (await datosClienteRed(s.uid)).c;
    if (ya) return verCuenta(s, ya);
    if (b.aceptoTerminos !== true || b.aceptoPrivacidad !== true) falla(400, 'Tenés que aceptar los términos y la política de privacidad');
    if (b.mayorDeEdad !== true) falla(400, 'Confirmá que sos mayor de 18 años o que un adulto responsable supervisa tu cuenta');
    for (const k of ['nombre', 'apellido', 'whatsapp']) if (vacio(b[k])) falla(400, `Completá tu ${k === 'whatsapp' ? 'WhatsApp' : k}`, { campo: k });
    const id = 'c' + azar(12);
    const c = { ...(await leerDatosCliente(b)), uid: s.uid, perfilId: id, foto: '', terminos: { version: limpio(b.versionLegal, 20) || '1', aceptadoEn: Date.now(), mayorDeEdad: true }, creadoEn: Date.now() };
    if (!(await bd.crear('usuarioswayshop/' + s.uid, c))) return verCuenta(s, (await datosClienteRed(s.uid)).c);
    await bd.guardar('vinculosRed/' + s.uid, { cliente: id });
    await publicarFichaCliente(id, s.uid, c);
    fondo(deps.registrarLegales({ uid: s.uid, nombre: c.nombre, apellido: c.apellido, telefono: c.whatsapp, codigoVendedor: '', version: c.terminos.version }, req));
    return verCuenta(s, c);
  });
  ruta('PATCH', '/cuenta', async ({ req }) => {
    const { s, c, ruta: rutaCliente } = await cliente(req), b = await cuerpo(req);
    const r = await leerDatosCliente(b, c);
    if (b.foto !== undefined) r.foto = fotosPropias([b.foto], c.perfilId)[0] || '';
    await bd.guardar(rutaCliente, r);
    const nuevo = { ...c, ...r };
    await publicarFichaCliente(c.perfilId, s.uid, nuevo);
    if (r.rol !== undefined) memo.borrar('vendedores');
    return verCuenta(s, nuevo);
  });
  ruta('POST', '/cuenta/uso', async ({ req }) => {
    const { s, c, ruta: rutaCliente } = await cliente(req), b = await cuerpo(req);
    const uso = usoValido(b.uso) || falla(400, 'Elegí cómo vas a usar Wayshop hoy');
    const r = { uso, rol: uso === 'cliente' ? 'cliente' : 'vendedor' };
    await bd.guardar(rutaCliente, r);
    if (r.rol !== (c.rol === 'vendedor' ? 'vendedor' : 'cliente')) { await publicarFichaCliente(c.perfilId, s.uid, { ...c, ...r }); memo.borrar('vendedores'); }
    return { uso };
  });
  ruta('DELETE', '/cuenta', async ({ req }) => {
    const s = await sesion(req), { c, ruta: rutaCliente } = await datosClienteRed(s.uid);
    if (!c) falla(404, 'No encontramos tu cuenta');
    const pubs = await bd.consultar('publicaciones', { donde: { autorId: c.perfilId }, limite: 300 });
    await Promise.all(pubs.map(p => bd.guardar('publicaciones/' + p.id, { estado: 'eliminada', texto: '', fotos: [] })));
    const [coms, guard] = await Promise.all([bd.consultar('comentariosRed', { donde: { uid: s.uid }, limite: 1000 }), bd.consultar('guardadosRed', { donde: { uid: s.uid }, limite: 500 })]);
    await Promise.all([...coms.filter(d => d.datos.estado === 'activo').map(d => Promise.all([bd.guardar('comentariosRed/' + d.id, { estado: 'borrado', texto: '' }), bd.sumar('publicaciones/' + d.datos.publicacion, { comentarios: -1 })])),
      ...guard.map(d => bd.borrar('guardadosRed/' + d.id))]);
    const [sigue, lo] = await Promise.all([bd.consultar('seguidoresRed', { donde: { seguidor: c.perfilId }, limite: 500 }), bd.consultar('seguidoresRed', { donde: { seguido: c.perfilId }, limite: 1000 })]);
    await Promise.all([...sigue.map(d => Promise.all([bd.borrar('seguidoresRed/' + d.id), bd.sumar('perfilesPublicos/' + d.datos.seguido, { seguidores: -1 })])), ...lo.map(d => Promise.all([bd.borrar('seguidoresRed/' + d.id), bd.sumar('perfilesPublicos/' + d.datos.seguidor, { siguiendo: -1 })]))]);
    const [favs, comP] = await Promise.all([bd.consultar('favoritosRed', { donde: { uid: s.uid }, limite: 500 }), bd.consultar('comentariosPerfilRed', { donde: { uid: s.uid }, limite: 500 })]);
    await Promise.all([...favs.map(d => bd.borrar('favoritosRed/' + d.id)), ...comP.filter(d => d.datos.estado === 'activo').map(d => Promise.all([bd.guardar('comentariosPerfilRed/' + d.id, { estado: 'borrado', texto: '' }), bd.sumar('perfilesPublicos/' + d.datos.perfil, { comentariosPerfil: -1 })]))]);
    const avisos = await bd.consultar('notificacionesRed', { donde: { uid: s.uid }, limite: 500 });
    await Promise.all([...avisos.map(d => bd.borrar('notificacionesRed/' + d.id)), bd.borrar('afinidadRed/' + s.uid)]);
    await Promise.all([bd.borrar(rutaCliente), bd.borrar('interesesCliente/' + s.uid), bd.borrar('perfilesPublicos/' + c.perfilId), bd.guardar('vinculosRed/' + s.uid, { cliente: null })]);
    memo.borrar('p:' + c.perfilId); memo.borrar('recientes'); memo.borrar('datosVendedores');
    return { eliminada: true, esVendedor: esVendedor(await usuarioRW(s.uid)) };
  });

  function fotosPropias(l, perfilId, max = 4) {
    return (Array.isArray(l) ? l : []).filter(f => typeof f === 'string' && (f.startsWith('/fotos/' + perfilId + '/') && !f.includes('..') || (env.DEMO && f.startsWith('data:image/')))).slice(0, max);
  }
  ruta('POST', '/fotos', async ({ req }) => {
    const comoVendedor = new URL(req.url).searchParams.get('perfil') === 'vendedor';
    let s, id;
    if (comoVendedor) { const x = await vendedor(req); s = x.s; id = (await perfilVendedor(x.s.uid, x.u)).id; }
    else { const x = await cliente(req); s = x.s; id = x.c.perfilId; }
    if (!deps.fotos) falla(503, 'La carga de fotos todavía no está configurada');
    const bytes = new Uint8Array(await req.arrayBuffer());
    if (!bytes.length || bytes.length > 5 * 1024 * 1024) falla(400, 'La imagen supera los 5 MB');
    const hex = [...bytes.slice(0, 12)].map(b => b.toString(16).padStart(2, '0')).join('');
    const tipo = hex.startsWith('ffd8ff') ? ['jpg', 'image/jpeg'] : hex.startsWith('89504e47') ? ['png', 'image/png']
      : hex.startsWith('52494646') && hex.slice(16) === '57454250' ? ['webp', 'image/webp'] : falla(400, 'Formato no permitido. Usá JPG, PNG o WEBP');
    await limitar(s.uid, 'fotos', 60);
    const nombre = `${id}/${idReciente()}.${tipo[0]}`;
    return { url: await deps.fotos.guardar(nombre, bytes, tipo[1]) };
  });

  ruta('POST', '/publicaciones', async ({ req, fondo }) => {
    const b = await cuerpo(req);
    const texto = limpio(b.texto, 800);
    const comun = { texto, creadoEn: Date.now(), estado: 'activa', denuncias: 0 };
    let pub = Object();
    if (b.tipo === 'servicio') {
      const a = await autorDeVenta(req, b.como === 'vendedor');
      const l = Array.isArray(b.servicios) ? b.servicios.slice(0, 10) : [];
      if (!l.length) falla(400, 'Completá los datos del servicio');
      const propios = l.map(x => servicioPropio(x, a.perfilId));
      await limitar(a.s.uid, 'publicar', 20);
      pub = { ...comun, texto: texto1500(b.texto), tipo: 'venta', servicio: true, autorTipo: a.tipo, uid: a.s.uid, autorId: a.perfilId, titulo: limpio(b.titulo, 120) || propios[0].nombre,
        propios, productos: [], fotos: [], ciudadClave: a.ciudadClave, provincia: a.provincia };
      memo.borrar('vendedores');
    } else if (b.tipo === 'venta') {
      const a = await autorDeVenta(req, b.como === 'vendedor');
      const l = Array.isArray(b.productos) ? b.productos.slice(0, 20) : [];
      if (!l.length) falla(400, 'Agregá un producto');
      const propios = l.map(x => productoPropio(x, a.perfilId));
      await limitar(a.s.uid, 'publicar', 20);
      pub = { ...comun, texto: texto1500(b.texto), tipo: 'venta', autorTipo: a.tipo, uid: a.s.uid, autorId: a.perfilId, titulo: limpio(b.titulo, 120) || propios[0].nombre,
        propios, productos: [], fotos: [], ciudadClave: a.ciudadClave, provincia: a.provincia, ...leerDisponible(b.disponible) };
      if (a.tipo === 'vendedor') memo.borrar('vendedores');
    } else if (b.como === 'vendedor') {
      const { s, u } = await vendedor(req);
      const ctx = await contexto(), t = limpio(b.tienda, 60);
      const tienda = (await tiendasDe(s.uid, u)).find(x => x.id === t);
      if (!tienda || !tienda.activa) falla(400, 'Primero configurá los márgenes de esta tienda en Revende Ways');
      if (!u.whatsappRevendedor && !u.telefono) falla(400, 'Cargá tu WhatsApp en Revende Ways antes de publicar');
      const armar = (cat, id, nombre) => {
        const e = cat ? { cat, prod: productoDe(ctx, cat, id) } : buscarEnTienda(ctx, t, id, nombre);
        if (!e || !e.prod || e.prod.eliminado || !catsDeTienda(t).includes(e.cat)) falla(400, 'Uno de los productos ya no está en el catálogo');
        if (!hayStock(ctx, u, e.cat, e.prod.id)) falla(400, `"${e.prod.nombre}" está sin stock`);
        if (!precioVenta(ctx, u, t, e.cat, e.prod)) falla(400, `"${e.prod.nombre}" no tiene un margen válido`);
        return copiaProducto(ctx, u, t, e.cat, e.prod);
      };
      pub = { ...comun, autorTipo: 'vendedor', uid: s.uid, tienda: t, titulo: limpio(b.titulo, 120), ...leerDisponible(b.disponible) };
      if (b.tipo === 'combo') {
        if (!/^[\w-]{3,80}$/.test(b.comboId || '')) falla(400, 'Elegí un combo');
        const c = await bd.leer(`usuarios/${s.uid}/combos/${b.comboId}`);
        if (!c || c.activo === false) falla(400, 'Ese combo está apagado o ya no existe');
        if ((c.productos || []).length > 10) falla(400, 'Solo se permite publicar Combos de hasta 10 productos.');
        const faltan = faltantesDeCombo(ctx, u, t, c.productos);
        if (faltan.length) falla(409, (faltan.length > 1 ? 'Estos productos del combo ya no están disponibles: ' : 'Este producto del combo ya no está disponible: ') + faltan.join(', ') + '. Actualizá el combo en Revende Ways.',
          { comboDesactualizado: true, faltan, actualizar: enlaceActualizarCombo(b.comboId, c.categoria || t, c.productos) });
        pub.tipo = 'combo';
        pub.productos = (c.productos || []).map(x => armar(null, x.id, x.nombre));
        pub.combo = { id: b.comboId, nombre: limpio(c.nombre, 80) || 'Combo', precio: num(c.precioFinal) };
      } else {
        const l = Array.isArray(b.productos) ? b.productos.slice(0, 20) : [];
        if (!l.length) falla(400, 'Elegí al menos un producto');
        pub.productos = l.map(x => armar(limpio(x.cat, 60), x.id));
        pub.tipo = 'productos';
        if (b.tipo === 'promocion' && b.regalo === true) {
          const regalo = regaloDe(u, t);
          if (!regalo) falla(400, 'Esta tienda no tiene un producto de regalo activo');
          if (l.length > 4) falla(400, 'Podés elegir hasta 4 productos');
          const enlace = await enlaceTiendaRW(s.uid, u, t);
          if (!enlace) falla(409, 'Todavía no encontramos el enlace de esta tienda en Revende Ways. Probá de nuevo en unos minutos: guardamos lo que armaste.', { sinEnlace: true });
          pub.tipo = 'promocion'; pub.enlaceTienda = enlace;
          pub.promocion = { nombre: regalo.nombre, regalo: { condicionDe: regalo.condicionDe } };
        } else if (b.tipo === 'promocion') {
          const promo = promoDe(u, t, t);
          if (!promo) falla(400, 'Esta tienda no tiene una promoción activa');
          const conDescuento = pub.productos.filter(x => x.antes > x.precio);
          if (!conDescuento.length) falla(400, 'Ninguno de los productos elegidos entra en la promoción');
          pub.productos = conDescuento; pub.tipo = 'promocion';
          pub.promocion = { nombre: limpio(promo.nombre, 80) || 'Promoción' };
        }
      }
      await limitar(s.uid, 'publicar', 20);
      const pf = await perfilVendedor(s.uid, u, { activo: true });
      Object.assign(pub, { autorId: pf.id, ciudadClave: pf.ciudadClave || '', provincia: pf.provincia || '', fotos: fotosPropias(b.fotos, pf.id) });
      memo.borrar('vendedores');
    } else {
      const { s, c } = await cliente(req);
      const fotos = fotosPropias(b.fotos, c.perfilId);
      if (texto.length < 3 && !fotos.length) falla(400, 'Escribí algo o agregá una foto');
      await limitar(s.uid, 'publicar', 10);
      const experiencia = b.tipo === 'experiencia';
      pub = { ...comun, tipo: experiencia ? 'experiencia' : 'cliente', autorTipo: 'cliente', uid: s.uid, autorId: c.perfilId, fotos, productos: [], ciudadClave: c.ciudadClave || '', provincia: c.provincia || '' };
      if (!experiencia) { fondo(anotarInteres(s.uid, { texto, peso: 3 })); pub.avisarVendedores = true; }
    }
    const id = idReciente(), avisarVend = pub.avisarVendedores; delete pub.avisarVendedores;
    await bd.guardar('publicaciones/' + id, pub);
    memo.borrar('recientes'); memo.borrar('datosVendedores');
    let pedirHorario = false;
    if (esVentaPub(pub) && !(await bd.leer('horariosRed/' + pub.uid))) {
      pedirHorario = true;
      await bd.guardar('horariosRed/' + pub.uid, { pendiente: true, creadoEn: Date.now() }); memo.borrar('horarios'); memo.borrar('faltaHorario:' + pub.uid);
      if (await bd.crear('avisosRed/config_horario_' + pub.uid, { creadoEn: Date.now() }))
        await bd.guardar('notificacionesRed/' + idReciente(), { uid: pub.uid, de: pub.autorId, accion: 'config_horario', leida: false, creadoEn: Date.now() });
    }
    if (avisarVend) await avisarPorConsulta({ id, ...pub }).catch(e => console.warn('avisos de consulta:', e && e.message));
    return { publicacion: await hidratar({ id, ...pub }), ...(pedirHorario ? { pedirHorario: true } : {}) };
  });
  async function pubPropia(req, id) {
    const s = await sesion(req), pub = await pubPorId(id);
    if (!pub || pub.estado === 'eliminada') falla(404, 'Esta publicación ya no existe');
    if (pub.uid !== s.uid) falla(403, 'Esta publicación no es tuya');
    return pub;
  }
  ruta('PATCH', '/publicaciones/:id', async ({ req, p }) => {
    const pub = await pubPropia(req, p.id), b = await cuerpo(req), r = {};
    if (b.texto !== undefined) r.texto = limpio(b.texto, 800);
    if (b.pausada !== undefined) {
      if (!['activa', 'pausada'].includes(pub.estado)) falla(403, 'Esta publicación está en revisión');
      r.estado = b.pausada ? 'pausada' : 'activa';
    }
    await bd.guardar('publicaciones/' + p.id, r);
    memo.borrar('recientes'); memo.borrar('datosVendedores');
    return { publicacion: await hidratar({ ...pub, ...r }) };
  });
  ruta('DELETE', '/publicaciones/:id', async ({ req, p }) => {
    await pubPropia(req, p.id);
    await bd.guardar('publicaciones/' + p.id, { estado: 'eliminada' });
    memo.borrar('recientes'); memo.borrar('datosVendedores');
    return { eliminada: true };
  });
  const REF = /^(p:[a-z0-9]{4,16}|r:[\w-]{1,60}:\d{1,12})$/;
  const refDe = x => (x.pid ? 'p:' + x.pid : `r:${x.cat}:${Number(x.id)}`);
  async function guardarPub(id, cambios) { await bd.guardar('publicaciones/' + id, cambios); memo.borrar('recientes'); memo.borrar('datosVendedores'); memo.borrar('pub:' + id); }
  ruta('POST', '/publicaciones/:id/productos', async ({ req, p }) => {
    const pub = await pubPropia(req, p.id), b = await cuerpo(req);
    if (pub.estado === 'revision') falla(403, 'Esta publicación está en revisión');
    if (pub.tipo === 'venta') {
      if ((pub.propios || []).length >= 20) falla(400, 'Llegaste al máximo de 20 productos en esta publicación');
      const propios = [...(pub.propios || []), pub.servicio ? servicioPropio(b, pub.autorId) : productoPropio(b, pub.autorId)];
      await guardarPub(p.id, { propios });
      return { publicacion: await hidratar({ ...pub, propios }) };
    }
    if (pub.autorTipo !== 'vendedor' || !['productos', 'promocion'].includes(pub.tipo)) falla(400, 'A esta publicación no se le pueden agregar productos');
    const { s, u } = await vendedor(req), ctx = await contexto(), t = pub.tienda;
    const tienda = (await tiendasDe(s.uid, u)).find(x => x.id === t);
    if (!tienda || !tienda.activa) falla(400, 'Primero configurá los márgenes de esta tienda en Revende Ways');
    const productos = [...(pub.productos || [])];
    for (const x of (Array.isArray(b.productos) ? b.productos : []).slice(0, 20)) {
      const cat = limpio(x.cat, 60), prod = catsDeTienda(t).includes(cat) ? productoDe(ctx, cat, x.id) : null;
      if (!prod || prod.eliminado) falla(400, 'Uno de los productos ya no está en el catálogo');
      if (productos.some(y => y.cat === cat && Number(y.id) === Number(prod.id))) continue;
      if (!hayStock(ctx, u, cat, prod.id)) falla(400, `"${prod.nombre}" está sin stock`);
      if (!precioVenta(ctx, u, t, cat, prod)) falla(400, `"${prod.nombre}" no tiene un margen válido`);
      productos.push(copiaProducto(ctx, u, t, cat, prod));
    }
    if (productos.length > 20) falla(400, 'Llegaste al máximo de 20 productos en esta publicación');
    if (productos.length === (pub.productos || []).length) falla(400, 'Elegí al menos un producto nuevo');
    await guardarPub(p.id, { productos });
    return { publicacion: await hidratar({ ...pub, productos }) };
  });
  ruta('PATCH', '/publicaciones/:id/productos/:ref', async ({ req, p }) => {
    const pub = await pubPropia(req, p.id), b = await cuerpo(req);
    if (pub.tipo !== 'venta') falla(400, 'El stock de los productos de Revende Ways se maneja desde tu tienda');
    const propios = (pub.propios || []).map(x => {
      if (refDe(x) !== p.ref) return x;
      const y = { ...x };
      if ('agotado' in b) y.agotado = !!b.agotado;
      if (Array.isArray(b.sinStock) && x.variantes) y.sinStock = [...new Set(b.sinStock.map(o => limpio(o, 40)))].filter(o => x.variantes.opciones.includes(o));
      return y;
    });
    await guardarPub(p.id, { propios });
    return { publicacion: await hidratar({ ...pub, propios }) };
  });
  ruta('DELETE', '/publicaciones/:id/productos/:ref', async ({ req, p }) => {
    const pub = await pubPropia(req, p.id), campo = pub.tipo === 'venta' ? 'propios' : 'productos';
    if (pub.tipo === 'combo') falla(400, 'Los productos de un combo se cambian desde Revende Ways');
    const l = (pub[campo] || []).filter(x => refDe(x) !== p.ref);
    if (!l.length) falla(400, 'La publicación necesita al menos un producto. Si querés, eliminá la publicación.');
    await guardarPub(p.id, { [campo]: l });
    return { publicacion: await hidratar({ ...pub, [campo]: l }) };
  });

  const DOMINIO_RED = env.DOMINIO || 'https://wayshop.revendeways.shop';
  const primerNombre = s => (limpio(s, 40).split(/\s+/)[0] || '');
  async function consultaPropia(req, fondo, entradas, opciones = {}) {
    const { s, c } = await cliente(req);
    entradas = (Array.isArray(entradas) ? entradas : []).slice(0, 30);
    const pubs = new Map();
    for (const it of entradas) {
      const id = String((it && it.publicacion) || '');
      if (pubs.has(id)) continue;
      const pb = await pubPorId(id);
      if (!pb || pb.estado !== 'activa' || pb.tipo !== 'venta') falla(404, 'Esta publicación ya no está disponible');
      pubs.set(id, pb);
    }
    const todas = [...pubs.values()], pub = todas[0];
    if (!pub) falla(400, 'Elegí al menos un producto');
    for (const pb of todas) { const h = await cerradoPara(pb.uid, s.uid); if (h) fallaCerrado(await perfilPorId(pb.autorId), h); }
    if (todas.some(x => x.uid !== pub.uid)) falla(400, 'Cada pedido es con un solo vendedor');
    if (todas.some(x => !!x.servicio !== !!pub.servicio)) falla(400, 'Los servicios se contratan aparte de los productos');
    if (pub.uid === s.uid) falla(400, 'No podés comprarte a vos mismo');
    mismaCiudadOFalla(c, await perfilPorId(pub.autorId));
    const items = entradas;
    if (!items.length) falla(400, 'Elegí al menos un producto');
    const lineas = items.map(it => {
      const pb = pubs.get(String(it.publicacion)), x = (pb.propios || []).find(y => y.pid === it.pid);
      if (!x) falla(409, 'Uno de los productos ya no está en la publicación');
      if (x.agotado || propioPublico(x).estado === 'sin_stock') falla(409, `"${x.nombre}" está sin stock`, { sinStock: true });
      let variante = '';
      if (x.variantes && x.variantes.opciones.length) {
        variante = limpio(it.variante, 40);
        if (!x.variantes.opciones.includes(variante)) falla(400, `Elegí ${{ talles: 'el talle', colores: 'el color', tamanos: 'el tamaño', opciones: 'una opción' }[x.variantes.tipo]} de "${x.nombre}"`);
        if (sinStockDe(x).includes(variante)) falla(409, `"${x.nombre}" en ${variante} está sin stock`, { sinStock: true });
      }
      const cantidad = x.servicio ? 1 : Math.floor(num(it.cantidad) || 1);
      if (cantidad < 1 || cantidad > 50) falla(400, 'La cantidad tiene que ser entre 1 y 50');
      let m2 = 0, precio = x.precio;
      if (x.servicio && x.servicio.modo === 'm2') {
        m2 = Math.round(num(it.m2) * 100) / 100;
        if (!(m2 > 0 && m2 <= 100000)) falla(400, `Ingresá los metros cuadrados para "${x.nombre}"`, { campo: 'm2' });
        precio = Math.round(x.precio * m2);
      }
      return { pb, x, variante, cantidad, m2, precio };
    });
    const tel = await whatsappDelAutor(pub);
    if (!tel) falla(409, 'Este vendedor todavía no cargó su WhatsApp');
    const opc = opciones && typeof opciones === 'object' ? opciones : {};
    const entrega = pub.servicio ? '' : ['retiro', 'domicilio'].includes(opc.entrega) ? opc.entrega : '';
    if (entrega === 'domicilio' && !limpio(c.direccion)) falla(400, 'Completá tu dirección en tu perfil (Mis datos) para recibirlo a domicilio', { completarDireccion: true });
    const envio = entrega === 'domicilio' ? await envioDe(pub.uid) : 0, pago = entrega === 'domicilio' && opc.pago === 'al_recibir' ? 'al_recibir' : 'junto';
    await sinComprasSinConfirmar(s.uid);
    const porPub = new Map(); for (const l of lineas) porPub.set(l.pb, (porPub.get(l.pb) || 0) + l.cantidad);
    for (const [pb, n] of porPub) alcanzaDisponible(pb, n);
    await limitar(s.uid, 'consultar', 60);
    const hechas = [];
    try { for (const [pb, n] of porPub) if (await reservarDisponible(pb, n)) hechas.push([pb, n]); }
    catch (e) { for (const [pb, n] of hechas) await devolverDisponible(pb, n); throw e; }
    const autor = await perfilPorId(pub.autorId), total = lineas.reduce((a, l) => a + l.precio * l.cantidad, 0), serv = !!pub.servicio, varias = todas.length > 1;
    const msg = [`Hola ${autor ? primerNombre(autor.nombre) : ''}, soy ${primerNombre(c.nombre) || 'un cliente'} y vengo desde Wayshop.`.replace('Hola ,', 'Hola,'),
      serv ? 'Vi tu servicio y quiero contratar:' : varias ? 'Vi tu catálogo y quiero comprar:' : `Vi tu publicación y quiero comprar:`,
      ...lineas.map(l => serv ? `• ${l.x.nombre}${l.variante ? ` (${l.variante})` : ''}${l.m2 ? ` · ${String(l.m2).replace('.', ',')} m²` : ''}: ${pesosAR(l.precio)}`
        : `• ${l.x.nombre}${l.variante ? ` (${VARIANTES[l.x.variantes.tipo]}: ${l.variante})` : ''} × ${l.cantidad}: ${pesosAR(l.precio * l.cantidad)}`),
      ...(entrega === 'retiro' ? ['Entrega: lo retiro yo.'] : entrega === 'domicilio' ? [`Entrega: a domicilio, en ${limpio(c.direccion, 120)}.${envio ? ` Envío ${pesosAR(envio)}, ${pago === 'junto' ? 'lo pago junto con el total' : 'lo pago al recibir'}.` : ' El envío lo coordinamos.'}`] : []),
      ...(lineas.length > 1 || (envio && pago === 'junto') ? [`Total${envio && pago === 'junto' ? ' con envío' : ''}: ${pesosAR(total + (pago === 'junto' ? envio : 0))}`] : []),
      serv ? '¿Tenés disponibilidad? Contame cómo coordinamos el trabajo y el pago. ¡Gracias!' : `¿Lo tenés disponible? Contame cómo coordinamos el pago y ${entrega === 'retiro' ? 'el retiro' : entrega === 'domicilio' ? 'el envío' : 'la entrega'}. ¡Gracias!`,
      varias ? `${DOMINIO_RED}/c/${pub.autorId}` : `${DOMINIO_RED}/p/${pub.id}`].join('\n');
    await bd.guardar('consultasRed/' + idReciente(), { estado: 'pendiente', compradorPerfil: c.perfilId, publicacion: pub.id, comprador: s.uid, vendedorUid: pub.uid,
      items: lineas.map(l => ({ pid: l.x.pid, variante: l.variante, cantidad: l.cantidad, precio: l.precio, ...(l.m2 ? { m2: l.m2 } : {}), ...(varias ? { pub: l.pb.id } : {}) })), creadoEn: Date.now(),
      ...(entrega ? { entrega, ...(entrega === 'domicilio' ? { pago, envio } : {}) } : {}),
      ...(serv ? { servicio: true, peso: Math.max(...lineas.map(l => (l.x.servicio ? pesoServicio(l.x, l.m2) : 1))) } : {}) });
    for (const pb of todas) fondo(sumarInteraccion(pb, s.uid, 'compra', 5));
    await Promise.all([sumarAfinidad(s.uid, pub.autorId, 6), anotarCliente(pub.uid, pub.autorId, s.uid, c.perfilId),
      avisar(pub.uid, c.perfilId, 'pedido', { pub: pub.id, titulo: varias ? `${lineas.length} productos del catálogo` : tituloPub(pub), ...(serv ? { servicio: true } : {}) })]);
    if (serv) fondo(empujar(pub.uid, { titulo: '¡Te contrataron! 🛠️', texto: `${primerNombre(c.nombre) || 'Un cliente'} quiere contratar ${lineas.map(l => l.x.nombre).join(', ')}${total ? ` · ${pesosAR(total)}` : ''}`, enlace: '/redsocial#/pedidos-recibidos' }).catch(() => null));
    return { whatsapp: `https://wa.me/${tel}?text=${encodeURIComponent(msg)}` };
  }
  ruta('POST', '/consultar', async ({ req, fondo }) => {
    const b = await cuerpo(req);
    await cliente(req);
    const pub = await pubPorId(b.publicacion);
    if (!pub || pub.estado !== 'activa' || pub.tipo !== 'venta') falla(404, 'Esta publicación ya no está disponible');
    const items = (Array.isArray(b.items) ? b.items : []).slice(0, 20);
    if (!items.length) falla(400, 'Elegí al menos un producto');
    return consultaPropia(req, fondo, items.map(it => ({ ...(it && typeof it === 'object' ? it : {}), publicacion: pub.id })), b);
  });
  ruta('POST', '/consultar-carrito', async ({ req, fondo }) => { const b = await cuerpo(req); return consultaPropia(req, fondo, b.items, b); });

  ruta('GET', '/perfil/:id/catalogo', async ({ req, p }) => {
    const v = await visitante(req), pf = await perfilPorId(p.id);
    if (!pf) falla(404, 'No encontramos este perfil');
    const pubs = (await bd.consultar('publicaciones', { donde: { autorId: p.id }, limite: 300 })).map(d => alDiaPub({ id: d.id, ...d.datos })).filter(x => x.estado === 'activa' && x.tipo !== 'cliente').sort((a, b) => (a.id < b.id ? -1 : 1));
    const productos = [];
    for (const pub of pubs.slice(0, 60)) {
      const h = await hidratar(pub, v.lugar);
      for (const x of h.propios || []) productos.push({ ...x, pub: pub.id, ref: 'p:' + x.pid, propio: true });
      if (!h.combo) for (const x of h.productos || []) productos.push({ ...x, pub: pub.id, ref: `r:${x.cat}:${Number(x.id)}`, tienda: h.tienda });
      if (productos.length >= 200) break;
    }
    const duena = !!(v.s && v.s.uid === pf.uid), est = await esteticaVisible(pf), guardada = pf.estetica || {};
    let tiendas = [];
    if (pf.tipo === 'vendedor') { const u = await usuarioRW(pf.uid); tiendas = (await tiendasDe(pf.uid, u)).filter(x => x.activa && !(pf.tiendasOcultas || []).includes(x.id)); }
    const [mg, sg] = await Promise.all([meGustaDePerfil(v, pf), datosDeSeguir(v, pf)]);
    return { productos: productos.slice(0, 200), perfil: tarjeta(pf, v.lugar), estetica: { nombre: est.nombre || '', colores: est.colores || null, portada: est.portada || '' }, tiendas, mio: duena, meGusta: mg, seguir: sg,
      ...(duena ? { esteticaGuardada: { nombre: guardada.nombre || '', colores: guardada.colores || null, portada: guardada.portada || '' }, plan: planPublico(await planDe(pf.uid)) } : {}) };
  });

  const idGuardado = (uid, pub, ref) => `guardadosRed/${uid}_${pub}_${ref.replace(/:/g, '-')}`;
  ruta('POST', '/guardados', async ({ req }) => {
    const v = await miembro(req), b = await cuerpo(req), ref = String(b.ref || '');
    if (ref !== 'pub' && !REF.test(ref)) falla(400, 'Producto inválido');
    const pub = await pubPorId(b.publicacion);
    if (!pub || pub.estado !== 'activa') falla(404, 'Esta publicación ya no está disponible');
    const r = idGuardado(v.s.uid, pub.id, ref);
    if (await bd.leer(r)) { await bd.borrar(r); return { guardado: false }; }
    await limitar(v.s.uid, 'guardar', 120);
    await bd.guardar(r, { uid: v.s.uid, publicacion: pub.id, ref, creadoEn: Date.now() });
    await sumarAfinidad(v.s.uid, pub.autorId, 3);
    return { guardado: true };
  });
  ruta('GET', '/guardados', async ({ req }) => {
    const v = await miembro(req);
    const l = (await bd.consultar('guardadosRed', { donde: { uid: v.s.uid }, limite: 200 })).map(d => d.datos).sort((a, b) => b.creadoEn - a.creadoEn);
    const productos = [], publicaciones = [];
    for (const g of l.slice(0, 100)) {
      const pub = await pubPorId(g.publicacion);
      if (!pub || pub.estado !== 'activa') continue;
      const h = await hidratar(pub, v.lugar);
      if (g.ref === 'pub') { publicaciones.push(h); continue; }
      const x = g.ref.startsWith('p:') ? (h.propios || []).find(y => 'p:' + y.pid === g.ref) : (h.productos || []).find(y => `r:${y.cat}:${Number(y.id)}` === g.ref);
      if (x) productos.push({ ...x, pub: pub.id, ref: g.ref, propio: g.ref.startsWith('p:'), tienda: h.tienda, autor: h.autor });
    }
    return { productos, publicaciones };
  });

  async function perfilQueActua(v, pub) {
    if (pub && v.s && pub.uid === v.s.uid && pub.autorTipo === 'vendedor') return pub.autorId;
    if (v.c) return v.c.perfilId;
    const pv = (await vinculo(v.s.uid)).vendedor;
    return pv || falla(403, 'Creá tu cuenta para continuar', { registrarse: true });
  }
  ruta('POST', '/publicaciones/:id/megusta', async ({ req, p }) => {
    const v = await miembro(req), pub = await pubPorId(p.id);
    if (!pub || pub.estado !== 'activa') falla(404, 'Esta publicación ya no está disponible');
    const quien = await perfilQueActua(v, pub), r = `meGustaRed/${pub.id}_${quien}`;
    let me;
    if (await bd.crear(r, { publicacion: pub.id, perfil: quien, uid: v.s.uid, creadoEn: Date.now() })) { await bd.sumar('publicaciones/' + pub.id, { meGusta: 1 }); me = true; }
    else { await bd.borrar(r); await bd.sumar('publicaciones/' + pub.id, { meGusta: -1 }); me = false; }
    let ult = (Array.isArray(pub.ultimosMG) ? pub.ultimosMG : []).filter(x => x !== quien);
    if (me) ult = [quien, ...ult].slice(0, 3);
    else if (ult.length < 3 && num(pub.meGusta) - 1 > ult.length) ult = (await bd.consultar('meGustaRed', { donde: { publicacion: pub.id }, limite: 50 })).map(d => d.datos).filter(d => d.perfil !== quien).sort((a, b) => num(b.creadoEn) - num(a.creadoEn)).slice(0, 3).map(d => d.perfil);
    await bd.guardar('publicaciones/' + pub.id, { ultimosMG: ult });
    memo.borrar('pub:' + pub.id);
    if (me) await Promise.all([sumarAfinidad(v.s.uid, pub.autorId, 2), avisar(pub.uid, quien, 'megusta_pub', { pub: pub.id, titulo: tituloPub(pub) }, pub.id), rehecho(pub.uid, quien, 'quito_megusta', pub.id)]);
    else { await anularAvisos(pub.uid, quien, ['megusta_pub'], x => x.pub === pub.id, 'megusta_pub_' + pub.id); await avisarDeshecho(pub.uid, quien, 'quito_megusta', { pub: pub.id, titulo: tituloPub(pub) }, pub.id); }
    return { meGusta: me, total: Math.max(0, num(pub.meGusta) + (me ? 1 : -1)) };
  });
  ruta('GET', '/megusta', async ({ req, q }) => {
    const v = await visitante(req);
    const ids = String(q.get('pubs') || '').split(',').filter(x => /^[\w-]{6,60}$/.test(x)).slice(0, 30);
    if (!v.s || !ids.length) return { mios: [] };
    const quien = v.c ? v.c.perfilId : (await vinculo(v.s.uid)).vendedor;
    const yo = [quien, (await vinculo(v.s.uid)).vendedor].filter(Boolean);
    const docs = await bd.leerVarios(ids.flatMap(id => yo.map(y => `meGustaRed/${id}_${y}`)));
    return { mios: [...new Set(docs.filter(Boolean).map(d => d.publicacion))] };
  });

  const COMENTARIO_MAX = 300;
  async function comentarioPublico(id, d, v, pub) {
    const a = await perfilPorId(d.autorId);
    const m = d.menciona ? await perfilPorId(d.menciona) : null;
    return { id, texto: d.texto, creadoEn: d.creadoEn, autor: tarjeta(a, v.lugar) || { id: '', nombre: 'Usuario', apellido: '', tipo: 'cliente' },
      mio: !!(v.s && d.uid === v.s.uid), puedeBorrar: !!(v.s && (d.uid === v.s.uid || pub.uid === v.s.uid)),
      meGusta: Math.max(0, num(d.meGusta)), meGustaMio: !!d.meGustaMio, responde: d.respondeA || '', menciona: m ? { id: m.id, nombre: m.nombre, apellido: m.apellido || '' } : null };
  }
  ruta('GET', '/publicaciones/:id/comentarios', async ({ req, p, q }) => {
    const v = await visitante(req), pub = await pubPorId(p.id);
    if (!pub || pub.estado !== 'activa') falla(404, 'Esta publicación ya no está disponible');
    const l = (await bd.consultar('comentariosRed', { donde: { publicacion: pub.id }, limite: 500 })).filter(d => d.datos.estado === 'activo' && !(v.bloqueados || []).includes(d.datos.autorId))
      .sort((a, b) => a.datos.creadoEn - b.datos.creadoEn || (a.id < b.id ? -1 : 1));
    const mostrar = q.get('todos') === '1' ? l.slice(-200) : l.slice(-2);
    const yoP = v.s ? [v.c && v.c.perfilId, (await vinculo(v.s.uid)).vendedor].filter(Boolean) : [];
    if (yoP.length && mostrar.length) {
      const docs = await bd.leerVarios(mostrar.flatMap(d => yoP.map(y => `meGustaComRed/${d.id}_${y}`)));
      mostrar.forEach((d, i) => { d.datos.meGustaMio = yoP.some((_, k) => !!docs[i * yoP.length + k]); });
    }
    return { total: l.length, comentarios: await Promise.all(mostrar.map(d => comentarioPublico(d.id, d.datos, v, pub))) };
  });
  ruta('POST', '/publicaciones/:id/comentarios', async ({ req, p }) => {
    const v = await miembro(req), b = await cuerpo(req), pub = await pubPorId(p.id);
    if (!pub || pub.estado !== 'activa') falla(404, 'Esta publicación ya no está disponible');
    if (largo(b.texto) > COMENTARIO_MAX) falla(400, `El comentario puede tener hasta ${COMENTARIO_MAX} caracteres`);
    const texto = limpio(String(b.texto || '').replace(/\s+/g, ' '), COMENTARIO_MAX);
    if (!texto) falla(400, 'Escribí tu comentario');
    const quien = await perfilQueActua(v, pub);
    const previo = /^[\w-]{6,60}$/.test(b.responde || '') ? await bd.leer('comentariosRed/' + b.responde) : null;
    const resp = previo && previo.publicacion === pub.id && previo.estado === 'activo' ? previo : null;
    await limitar(v.s.uid, 'comentar', 100);
    const id = idReciente(), d = { publicacion: pub.id, uid: v.s.uid, autorId: quien, texto, creadoEn: Date.now(), estado: 'activo', denuncias: 0, ...(resp ? { respondeA: b.responde, menciona: resp.autorId } : {}) };
    await bd.guardar('comentariosRed/' + id, d);
    await bd.sumar('publicaciones/' + pub.id, { comentarios: 1 }); memo.borrar('pub:' + pub.id);
    const datosAviso = { pub: pub.id, titulo: tituloPub(pub), texto: texto.slice(0, 80), comentario: id };
    await Promise.all([sumarAfinidad(v.s.uid, pub.autorId, 2),
      resp && resp.uid !== pub.uid ? avisar(resp.uid, quien, 'respuesta', datosAviso) : null,
      avisar(pub.uid, quien, resp && resp.uid === pub.uid ? 'respuesta' : 'comentario', datosAviso)]);
    return { comentario: await comentarioPublico(id, d, v, pub), total: Math.max(0, num(pub.comentarios)) + 1 };
  });
  ruta('POST', '/comentarios/:id/megusta', async ({ req, p }) => {
    const v = await miembro(req), d = /^[\w-]{6,60}$/.test(p.id) ? await bd.leer('comentariosRed/' + p.id) : null;
    if (!d || d.estado !== 'activo') falla(404, 'Este comentario ya no existe');
    const pub = await pubPorId(d.publicacion), quien = await perfilQueActua(v, pub), r = `meGustaComRed/${p.id}_${quien}`;
    let me;
    if (await bd.crear(r, { comentario: p.id, perfil: quien, uid: v.s.uid, creadoEn: Date.now() })) { await bd.sumar('comentariosRed/' + p.id, { meGusta: 1 }); me = true; }
    else { await bd.borrar(r); await bd.sumar('comentariosRed/' + p.id, { meGusta: -1 }); me = false; }
    if (me && pub) await Promise.all([avisar(d.uid, quien, 'megusta_com', { pub: pub.id, titulo: tituloPub(pub), texto: limpio(d.texto, 80) }, p.id), rehecho(d.uid, quien, 'quito_megusta', 'c' + p.id)]);
    else if (!me && pub) { await anularAvisos(d.uid, quien, ['megusta_com'], x => x.pub === pub.id && x.texto === limpio(d.texto, 80), 'megusta_com_' + p.id); await avisarDeshecho(d.uid, quien, 'quito_megusta', { pub: pub.id, titulo: tituloPub(pub) }, 'c' + p.id); }
    return { meGusta: me, total: Math.max(0, num(d.meGusta) + (me ? 1 : -1)) };
  });
  ruta('DELETE', '/comentarios/:id', async ({ req, p }) => {
    const s = await sesion(req), d = /^[\w-]{6,60}$/.test(p.id) ? await bd.leer('comentariosRed/' + p.id) : null;
    if (!d || d.estado !== 'activo') falla(404, 'Este comentario ya no existe');
    const pub = await pubPorId(d.publicacion);
    if (d.uid !== s.uid && !(pub && pub.uid === s.uid)) falla(403, 'Solo podés borrar tus comentarios o los de tus publicaciones');
    await bd.guardar('comentariosRed/' + p.id, { estado: 'borrado', texto: '' });
    if (pub) {
      await bd.sumar('publicaciones/' + pub.id, { comentarios: -1 }); memo.borrar('pub:' + pub.id);
      const es = x => x.comentario ? x.comentario === p.id : x.pub === pub.id && x.texto === String(d.texto || '').slice(0, 80);
      const otros = d.respondeA ? await bd.leer('comentariosRed/' + d.respondeA) : null;
      await Promise.all([...new Set([pub.uid, otros && otros.uid].filter(Boolean))].map(u => anularAvisos(u, d.autorId, ['comentario', 'respuesta'], es)));
      if (d.uid === s.uid && pub.uid !== s.uid) await avisarDeshecho(pub.uid, d.autorId, 'borro_comentario', { pub: pub.id, titulo: tituloPub(pub) }, p.id);
    }
    return { borrado: true };
  });
  ruta('POST', '/comentarios/:id/denunciar', async ({ req, p }) => {
    const v = await miembro(req), b = await cuerpo(req), d = /^[\w-]{6,60}$/.test(p.id) ? await bd.leer('comentariosRed/' + p.id) : null;
    if (!d || d.estado !== 'activo') falla(404, 'Este comentario ya no existe');
    if (d.uid === v.s.uid) falla(400, 'Es tu propio comentario');
    await limitar(v.s.uid, 'denunciar', 20);
    if (!(await bd.crear(`denunciasComentario/${p.id}_${v.s.uid}`, { comentario: p.id, publicacion: d.publicacion, uid: v.s.uid, motivo: limpio(b.motivo, 300) || 'Sin detalle', creadoEn: Date.now() }))) return { repetida: true };
    await bd.sumar('comentariosRed/' + p.id, { denuncias: 1 });
    if (num(d.denuncias) + 1 >= DENUNCIAS_PARA_OCULTAR) { await bd.guardar('comentariosRed/' + p.id, { estado: 'oculto' }); await bd.sumar('publicaciones/' + d.publicacion, { comentarios: -1 }); memo.borrar('pub:' + d.publicacion); }
    return { ok: true };
  });

  ruta('GET', '/vendedor/opciones', async ({ req }) => {
    const { s, u } = await vendedor(req);
    const [tiendas, combos, pf, ctx] = await Promise.all([tiendasDe(s.uid, u), bd.consultar(`usuarios/${s.uid}/combos`, { limite: 20 }), perfilVendedor(s.uid, u), contexto()]);
    return { perfil: tarjeta(pf), ubicacion: pf.telefonoUbic ? 'telefono' : 'domicilio', activo: !!pf.activo, sinWhatsapp: !u.whatsappRevendedor && !u.telefono,
      tiendas: tiendas.map(t => ({ ...t, promocion: (promoDe(u, t.id, t.id) || {}).nombre || (promoDe(u, t.id, t.id) ? 'Promoción' : null), promo: detallePromo(u, t.id) })),
      combos: combos.filter(d => d.datos.activo !== false).map(d => ({ id: d.id, nombre: d.datos.nombre || 'Combo', tienda: d.datos.categoria, precio: num(d.datos.precioFinal),
        faltan: faltantesDeCombo(ctx, u, d.datos.categoria, d.datos.productos), actualizar: enlaceActualizarCombo(d.id, d.datos.categoria, d.datos.productos),
        productos: (d.datos.productos || []).map(x => x.nombre),
        items: (d.datos.productos || []).slice(0, 30).map(x => { const e = buscarEnTienda(ctx, d.datos.categoria, x.id, x.nombre); return { nombre: limpio(x.nombre, 140), imagen: (e && e.prod && fotoDeProducto(e.prod)[0]) || fotoGuardada(x.imagen) }; }) })) };
  });
  ruta('POST', '/vendedor/enlace-tienda', async ({ req }) => {
    const { s, u } = await vendedor(req), b = await cuerpo(req), t = limpio(b.tienda, 60);
    if (!(await tiendasDe(s.uid, u)).some(x => x.id === t && x.activa)) falla(400, 'Primero configurá los márgenes de esta tienda en Revende Ways');
    const ya = await enlaceTiendaRW(s.uid, u, t);
    if (ya) return { enlace: ya, existia: true };
    const codigo = String(u.codigoVendedor || '').trim();
    if (!codigo) falla(400, 'No encontramos tu código de revendedor en Revende Ways');
    await limitar(s.uid, 'enlaceTienda', 10);
    const { cat, cfg, promo } = configEnlaceRW(u, t);
    const token = ((req.headers.get('Authorization') || '').match(/^Bearer\s+(.+)$/i) || [])[1] || '';
    let slug = '';
    for (let i = 0; i < 3 && !slug; i++) {
      try { slug = await deps.crearEnlaceTienda({ slugId: slugNuevo(u.nombre, u.apellido), codigoVendedor: codigo, uid: s.uid, cat, cfg, promo }, token); } catch (e) { console.warn('enlace tienda:', e && e.message); }
    }
    if (!slug || !SLUG_TIENDA.test(slug)) falla(503, 'No pudimos generar el enlace ahora. Probá de nuevo en unos minutos: guardamos lo que armaste.');
    return { enlace: 'https://revendeways.shop/tienda.html?s=' + encodeURIComponent(slug), existia: false };
  });
  ruta('GET', '/vendedor/productos', async ({ req, q }) => {
    const { s, u } = await vendedor(req);
    const ctx = await contexto(), t = q.get('tienda'), texto = limpio(q.get('q') || '', 80), ts = tokens(texto);
    const nums = clave(texto).split(' ').filter(x => /^\d{1,4}$/.test(x));
    if (!(await tiendasDe(s.uid, u)).some(x => x.id === t && x.activa)) falla(400, 'Primero configurá los márgenes de esta tienda en Revende Ways');
    const l = [];
    for (const cat of catsDeTienda(t)) for (const prod of (ctx.cats[listaDeCat(cat)] || new Map()).values()) {
      if (prod.eliminado || !hayStock(ctx, u, cat, prod.id)) continue;
      const op = opcionesDe(ctx, cat, prod);
      if (ts.length) {
        const palabras = tokens([prod.nombre, ...[].concat(prod.caracteristicas || []), prod.subcategoria, prod.info].filter(Boolean).join(' '));
        if (!ts.every(x => palabras.some(y => parecidas(x, y)))) continue;
      }
      if (nums.length) {
        const valores = [...op.talles, ...Object.values(op.molderia || {}).flat(), ...op.variantes, ...op.lineas.flatMap(z => z.opciones), ...clave(prod.nombre).split(' ')].map(z => clave(String(z)));
        if (!nums.every(n => valores.some(v => v === n || v.split(' ').includes(n)))) continue;
      }
      const pv = precioVenta(ctx, u, t, cat, prod);
      if (!pv || (q.get('promo') === '1' && !pv.pct)) continue;
      l.push({ cat, id: prod.id, nombre: prod.nombre, imagen: fotoDeProducto(prod)[0] || prod.imagen, imagenes: fotoDeProducto(prod),
        caracteristicas: [].concat(prod.caracteristicas || []).slice(0, 8).map(x => limpio(x, 300)), variantes: gruposDeOpciones(op), ...pv });
    }
    const ini = Math.max(0, num(q.get('desde')));
    return { productos: l.slice(ini, ini + 40), total: l.length, siguiente: ini + 40 < l.length ? ini + 40 : null };
  });
  function gruposDeOpciones(op) {
    const g = [];
    const talles = [...new Set([...op.talles, ...Object.values(op.molderia || {}).flat()])];
    if (talles.length) g.push({ nombre: 'Talles', opciones: talles });
    for (const l of op.lineas) g.push({ nombre: l.nombre, opciones: l.opciones });
    if (op.colores.length) g.push({ nombre: 'Colores', opciones: op.colores });
    if (op.variantes.length && !op.lineas.length) g.push({ nombre: 'Variantes', opciones: op.variantes });
    return g.map(x => ({ nombre: x.nombre, opciones: x.opciones.map(String).slice(0, 40) }));
  }
  ruta('POST', '/vendedor/sincronizar', async ({ req }) => {
    const s = await sesion(req);
    memo.borrar('u:' + s.uid); memo.borrar('alDia:' + s.uid); memo.borrar('bajas'); memo.borrar('ctx');
    const u = await usuarioRW(s.uid);
    if (!esVendedor(u)) falla(403, 'Esta cuenta no es de vendedor');
    const pf = await perfilVendedor(s.uid, u), tiendas = await tiendasDe(s.uid, u);
    const d = await bd.leer('indicesRed/tiendas');
    if (d) {
      const l = JSON.parse(d.tiendas).filter(x => x[0] !== s.uid), act = tiendas.filter(t => t.activa).map(t => t.id);
      if (act.length) l.push([s.uid, claveCiudad(u.ciudad, u.provincia), act]);
      const nuevo = JSON.stringify(l);
      if (nuevo !== d.tiendas) await bd.guardar('indicesRed/tiendas', { tiendas: nuevo });
    }
    for (const k of ['indiceTiendas', 'vendedores', 'sociedades']) memo.borrar(k);
    return { perfil: tarjeta(pf), activo: !!pf.activo, tiendas, ubicacion: pf.telefonoUbic ? 'telefono' : 'domicilio', sinWhatsapp: !u.whatsappRevendedor && !u.telefono };
  });
  ruta('POST', '/vendedor/perfil', async ({ req }) => {
    const { s, u } = await vendedor(req), b = await cuerpo(req), extra = {};
    if (b.genero !== undefined) extra.genero = ['vendedor', 'vendedora'].includes(b.genero) ? b.genero : '';
    if (b.activo !== undefined) extra.activo = !!b.activo;
    if (b.ubicacion !== undefined) {
      const { lat, lon } = b.ubicacion || {};
      if (b.ubicacion && !(Math.abs(Number(lat)) <= 90 && Math.abs(Number(lon)) <= 180)) falla(400, 'No pudimos leer tu ubicación');
      extra.telefonoUbic = b.ubicacion ? { lat: aprox(lat), lon: aprox(lon), en: Date.now() } : null;
    }
    const pf = await perfilVendedor(s.uid, u, extra);
    memo.borrar('vendedores'); memo.borrar('sociedades');
    return { perfil: tarjeta(pf), activo: !!pf.activo, ubicacion: pf.telefonoUbic ? 'telefono' : 'domicilio' };
  });

  ruta('GET', '/costos', async () => ({ retiro: COSTO_RETIRO, domicilio: COSTO_DOMICILIO }));
  ruta('POST', '/comprar', async ({ req, fondo }) => {
    const { s, c, ruta: rutaCliente } = await cliente(req), b = await cuerpo(req);
    memo.borrar('ctx');
    const claveCompra = /^[\w-]{10,60}$/.test(b.clave || '') ? b.clave : falla(400, 'Volvé a abrir el producto e intentá de nuevo');
    if (b.aceptoTerminos !== true || b.aceptoPrivacidad !== true) falla(400, 'Tenés que aceptar los términos y la política de privacidad');

    const previa = await bd.leer(`clavesRed/${s.uid}_${claveCompra}`);
    if (previa) {
      const pr = await bd.leer('pedidosRed/' + previa.pedido);
      if (pr && pr.estado === 'enviado') return { ok: true, repetido: true, pedido: previa.pedido, whatsapp: await enlaceWhatsapp(pr) };
      falla(409, 'Este pedido ya se está procesando. Miralo en "Mis pedidos" antes de volver a intentar.', { verPedidos: true });
    }

    const pub = b.publicacion ? await pubPorId(b.publicacion) : null;
    if (b.publicacion && (!pub || pub.estado !== 'activa')) falla(404, 'Esta publicación ya no está disponible');
    const esCombo = !!(pub && b.combo);
    const pf = await perfilPorId(pub ? pub.autorId : b.vendedor);
    if (pf) { const h = await cerradoPara(pf.uid, s.uid); if (h) fallaCerrado(pf, h); }
    const tiendaId = pub ? pub.tienda : b.tienda;
    const { u } = await tiendaAbierta(pf, tiendaId);
    if (pf.uid === s.uid) falla(400, 'No podés comprarte a vos mismo');
    const ctx = await contexto();
    const renglones = [];
    const tomar = (cat, id) => {
      const prod = catsDeTienda(tiendaId).includes(cat) ? productoDe(ctx, cat, id) : null;
      if (!prod || prod.eliminado || !hayStock(ctx, u, cat, id)) falla(409, 'Este producto está sin stock', { sinStock: true });
      return prod;
    };
    if (esCombo) {
      if (pub.tipo !== 'combo') falla(400, 'Esta publicación no es un combo');
      const vivo = await bd.leer(`usuarios/${pub.uid}/combos/${pub.combo.id}`);
      if (!vivo || vivo.activo === false) falla(409, 'Este combo ya no está disponible');
      let delCombo = pub.productos;
      if (Array.isArray(vivo.productos) && vivo.productos.length && vivo.productos.map(x => idNumero(x.id)).sort().join() !== pub.productos.map(x => Number(x.id)).sort().join()) {
        delCombo = vivo.productos.map(x => { const e = buscarEnTienda(ctx, tiendaId, x.id, x.nombre); if (!e || !e.prod) falla(409, 'Este combo ya no está disponible'); return { cat: e.cat, id: Number(e.prod.id) }; });
      }
      const datos = delCombo.map(x => {
        const prod = tomar(x.cat, x.id);
        const sel = validarSeleccion(opcionesDe(ctx, x.cat, prod), (b.combo || {})[x.cat + ':' + x.id]);
        const pv = precioVenta(ctx, u, tiendaId, x.cat, prod);
        return { cat: x.cat, prod, sel, antes: pv ? pv.antes : 0 };
      });
      const total = num(vivo.precioFinal), suma = datos.reduce((a, x) => a + x.antes, 0);
      if (total <= 0) falla(409, 'Este combo ya no está disponible');
      let acum = 0;
      datos.forEach((x, i) => {
        const precio = i === datos.length - 1 ? Math.max(0, total - acum) : suma > 0 ? Math.round(total * x.antes / suma) : Math.round(total / datos.length);
        acum += precio;
        renglones.push({ ...x, precio, cantidad: 1, comboRealId: pub.combo.id });
      });
    } else {
      const items = Array.isArray(b.items) && b.items.length ? b.items.slice(0, 20) : [{ cat: b.cat, id: b.id, seleccion: b.seleccion, cantidad: b.cantidad }];
      if (Array.isArray(b.items) && b.items.length && !pub && !(b.vendedor && b.tienda)) falla(400, 'Elegí los productos desde una publicación');
      const vistos = new Set();
      for (const it of items) {
        const cat = limpio(it.cat, 60), clave2 = cat + ':' + num(it.id) + ':' + JSON.stringify(it.seleccion || {});
        if (vistos.has(clave2)) continue; vistos.add(clave2);
        if (pub && Array.isArray(b.items) && b.items.length && !(pub.productos || []).some(x => x.cat === cat && Number(x.id) === Number(it.id))) falla(400, 'Uno de los productos no está en esta publicación');
        const prod = tomar(cat, it.id);
        const sel = validarSeleccion(opcionesDe(ctx, cat, prod), it.seleccion);
        const pv = precioVenta(ctx, u, tiendaId, cat, prod, sel);
        if (!pv) falla(409, avisoTienda(pf), { enActualizacion: true });
        const cantidad = Math.floor(num(it.cantidad) || 1);
        if (cantidad < 1 || cantidad > 50) falla(400, 'La cantidad tiene que ser entre 1 y 50');
        renglones.push({ cat, prod, sel, precio: pv.precio, cantidad, comboRealId: null });
      }
    }
    const subtotal = renglones.reduce((a, r) => a + r.precio * r.cantidad, 0);
    const entrega = b.entrega === 'retiro' ? 'retiro' : b.entrega === 'domicilio' ? 'domicilio' : falla(400, 'Elegí cómo recibís tu pedido');
    const costoEntrega = entrega === 'retiro' ? COSTO_RETIRO : COSTO_DOMICILIO;
    const total = subtotal + costoEntrega;
    if (!vacio(b.totalVisto) && num(b.totalVisto) !== total) falla(409, 'El precio cambió mientras comprabas. Revisá el nuevo total antes de confirmar.', { cambioPrecio: true, total });

    const envio = { ...c, ...(await leerDatosCliente(b.envio || {})) };
    mismaCiudadOFalla(envio, pf);
    const unidades = esCombo ? 1 : renglones.reduce((a, x) => a + x.cantidad, 0);
    alcanzaDisponible(pub, unidades);
    const falta = faltantes(envio).map(x => x.nombre);
    if (falta.length) falla(400, 'Completá los campos obligatorios (*): ' + falta.join(', '), { faltan: faltantes(envio) });
    if (!whatsappAR(u.whatsappRevendedor || u.telefono)) falla(409, 'Este vendedor aún no configuró su número de WhatsApp');
    await limitar(s.uid, 'comprar', 20);
    if (b.guardarDatos) {
      const g = {}; for (const k of ['nombre', 'apellido', 'whatsapp', 'direccion', 'direccionAlternativa', 'provincia', 'ciudad', 'ciudadClave', 'lat', 'lon', 'codigoPostal']) if (envio[k] !== undefined) g[k] = envio[k];
      await bd.guardar(rutaCliente, g); await publicarFichaCliente(c.perfilId, s.uid, { ...c, ...g });
    }

    await sinComprasSinConfirmar(s.uid);
    const reservado = await reservarDisponible(pub, unidades);
    const devolver = () => (reservado ? devolverDisponible(pub, unidades) : null);

    const idRed = idReciente();
    if (!(await bd.crear(`clavesRed/${s.uid}_${claveCompra}`, { pedido: idRed, creadoEn: Date.now() }))) { await devolver(); falla(409, 'Este pedido ya se está procesando', { verPedidos: true }); }
    const registro = { clienteUid: s.uid, clientePerfil: c.perfilId, clienteNombre: `${envio.nombre} ${envio.apellido}`, vendedorUid: pf.uid, vendedorPerfil: pf.id, publicacion: pub ? pub.id : '',
      combo: esCombo ? pub.combo.nombre : '', items: renglones.map(r => ({ nombre: r.prod.nombre, imagen: r.prod.imagen || '', cantidad: r.cantidad, precio: r.precio, detalle: textoSeleccion(r.sel) })),
      subtotal, costoEntrega, total, entrega, estado: 'procesando', creadoEn: Date.now() };
    await bd.guardar('pedidosRed/' + idRed, registro);

    const ahora = new Date();
    const fecha = ahora.toLocaleDateString('es-AR', { timeZone: ZONA }), hora = ahora.toLocaleTimeString('es-AR', { timeZone: ZONA, hour: '2-digit', minute: '2-digit' });
    const payload = {
      nombre: envio.nombre, apellido: envio.apellido, telefono: envio.whatsapp.slice(3), direccion: envio.direccion, direccionAlternativa: envio.direccionAlternativa,
      provincia: envio.provincia, ciudad: envio.ciudad, codigoPostal: envio.codigoPostal, codigoVendedor: u.codigoVendedor, nicho: catalogoReal(tiendaId), fecha, hora,
      productos: renglones.map(r => r.prod.nombre + (r.sel.molderia ? ` (${r.sel.molderia === 'hombre' ? 'Hombre' : 'Mujer'})` : '') + (r.sel.talle ? ` (T.${r.sel.talle})` : '')
        + (r.sel.variante ? ` (Variante: ${r.sel.variante})` : '') + (r.sel.color ? ` (Color: ${r.sel.color})` : '')),
      cantidades: renglones.map(r => r.cantidad), preciosIndividuales: renglones.map(r => r.precio),
      items: renglones.map(r => ({ nombre: r.prod.nombre, cantidad: r.cantidad, precio: r.precio, talle: r.sel.talle, variante: r.sel.variante, color: r.sel.color, molderia: r.sel.molderia,
        catalogo: catalogoReal(r.cat), precioCosto: 0, comboRealId: r.comboRealId })),
      subtotal, costoEntrega, total, tipoEntrega: entrega, estado: 'pendiente', terminosCondicionesAceptado: true, politicaPrivacidadAceptado: true,
      origen: 'redsocial', pedidoRedId: idRed,
    };
    let r;
    try { r = await deps.registrarPedido(payload, req); } catch (e) {
      await bd.guardar('pedidosRed/' + idRed, { estado: 'sin_confirmar' }); await devolver();
      falla(502, 'No pudimos confirmar si el pedido llegó. Revisá "Mis pedidos" o consultá al vendedor antes de repetirlo.', { verPedidos: true });
    }
    if (!r.ok) {
      await bd.guardar('pedidosRed/' + idRed, { estado: 'rechazado', motivo: limpio(r.error, 200) }); await devolver();
      falla(409, r.error ? limpio(r.error, 200) : 'El pedido no se pudo registrar. No se envió nada al vendedor.');
    }
    const listo = { estado: 'enviado', pedidoId: String(r.pedidoId), numero: r.numeroPedidoCliente || null };
    await bd.guardar('pedidosRed/' + idRed, listo);
    fondo(deps.registrarLegales({ uid: s.uid, nombre: envio.nombre, apellido: envio.apellido, telefono: envio.whatsapp.slice(3), codigoVendedor: u.codigoVendedor, pedidoId: r.pedidoId, version: (c.terminos || {}).version, fecha, hora }, req));
    if (pub) fondo(sumarInteraccion(pub, s.uid, 'compra', 5));
    await Promise.all([sumarAfinidad(s.uid, pf.id, 6), anotarCliente(pf.uid, pf.id, s.uid, c.perfilId), avisar(pf.uid, c.perfilId, 'pedido', { pub: pub ? pub.id : '', titulo: pub ? tituloPub(pub) : '', compra: 'r_' + idRed })]);
    fondo(anotarInteres(s.uid, { texto: renglones.map(x => x.prod.nombre).join(' '), cat: renglones[0].cat, precio: renglones[0].precio, peso: 4 }));
    return { ok: true, pedido: idRed, numero: listo.numero, total, whatsapp: await enlaceWhatsapp({ ...registro, ...listo }) };
  });
  const textoSeleccion = s => [s.molderia ? (s.molderia === 'hombre' ? 'Hombre' : 'Mujer') : '', s.talle ? 'Talle ' + s.talle : '', s.variante || '', s.color ? 'Color ' + s.color : ''].filter(Boolean).join(' · ');
  async function enlaceWhatsapp(p) {
    const u = await usuarioRW(p.vendedorUid);
    const msg = `Hola ${primerNombre(u.nombre)} acabo de confirmar un pedido en tu tienda a nombre de ${p.clienteNombre}, espero la factura pendiente de pago. Muchas gracias ♥`;
    return `https://wa.me/${whatsappAR(u.whatsappRevendedor || u.telefono)}?text=${encodeURIComponent(msg)}`;
  }

  const rutaPedidoRW = d => `usuarios/${d.vendedorUid}/pedidos/${d.pedidoId}`;
  async function situacion(d, leido) {
    if (d.estado !== 'enviado') return d.estado;
    if (d.entregadoEn) return 'entregado';
    const o = leido !== undefined ? leido : await bd.leer(rutaPedidoRW(d));
    if (!o) return 'cancelado';
    return o.estado && o.estado !== 'pendiente' ? 'aprobado' : 'pendiente';
  }
  async function verPedidos(l, para) {
    const abiertos = l.filter(d => d.datos.estado === 'enviado' && !d.datos.entregadoEn);
    const docs = await bd.leerVarios(abiertos.map(d => rutaPedidoRW(d.datos)));
    const leidos = new Map(abiertos.map((d, i) => [d.id, docs[i]]));
    await precargar([], l.map(d => d.datos.vendedorPerfil));
    return Promise.all(l.map(d => verPedido(d.id, d.datos, para, leidos.get(d.id))));
  }
  const verPedido = async (id, d, para, leido) => ({ id, numero: d.numero || null, creadoEn: d.creadoEn, items: d.items, combo: d.combo, total: d.total, entrega: d.entrega, situacion: await situacion(d, leido), motivo: d.motivo || '',
    calificado: d.calificado || 0, ...(para === 'vendedor' ? { cliente: d.clienteNombre } : { vendedor: tarjeta(await perfilPorId(d.vendedorPerfil)) }) });
  ruta('GET', '/mis-pedidos', async ({ req }) => {
    const { s } = await cliente(req);
    const l = await bd.consultar('pedidosRed', { donde: { clienteUid: s.uid }, limite: 40 });
    return { pedidos: await verPedidos(l) };
  });
  ruta('GET', '/vendedor/pedidos', async ({ req }) => {
    const { s } = await vendedor(req);
    const l = (await bd.consultar('pedidosRed', { donde: { vendedorUid: s.uid }, limite: 60 })).filter(d => d.datos.estado === 'enviado');
    return { pedidos: await verPedidos(l, 'vendedor') };
  });
  ruta('POST', '/pedidos/:id/entregado', async ({ req, p }) => {
    const s = await sesion(req);
    const d = /^\d{13}[a-z0-9]{6}$/.test(p.id) ? await bd.leer('pedidosRed/' + p.id) : null;
    if (!d || ![d.clienteUid, d.vendedorUid].includes(s.uid)) falla(404, 'No encontramos este pedido');
    const sit = await situacion(d);
    if (sit === 'entregado') return { situacion: 'entregado' };
    if (sit !== 'aprobado') falla(409, 'El vendedor todavía no aprobó este pedido');
    await bd.guardar('pedidosRed/' + p.id, { entregadoEn: Date.now(), entregaMarcadaPor: s.uid === d.vendedorUid ? 'vendedor' : 'cliente' });
    return { situacion: 'entregado' };
  });
  ruta('POST', '/pedidos/:id/calificar', async ({ req, p }) => {
    const { s, c } = await cliente(req), b = await cuerpo(req);
    const d = /^\d{13}[a-z0-9]{6}$/.test(p.id) ? await bd.leer('pedidosRed/' + p.id) : null;
    if (!d || d.clienteUid !== s.uid) falla(404, 'No encontramos este pedido');
    if (!d.entregadoEn) falla(409, 'Podés calificar cuando recibas el pedido');
    const n = Number(b.estrellas);
    if (!Number.isInteger(n) || n < 1 || n > 5) falla(400, 'Elegí entre 1 y 5 estrellas');
    const nueva = await bd.crear('calificaciones/' + p.id, { vendedorPerfil: d.vendedorPerfil, clienteNombre: `${c.nombre} ${c.apellido}`, estrellas: n, comentario: limpio(b.comentario, 300), creadoEn: Date.now() });
    if (!nueva) falla(409, 'Ya calificaste esta compra');
    await bd.sumar('perfilesPublicos/' + d.vendedorPerfil, { estrellasSuma: n, estrellasCant: 1 });
    await bd.guardar('pedidosRed/' + p.id, { calificado: n });
    memo.borrar('p:' + d.vendedorPerfil); memo.borrar('vendedores');
    return { calificado: n };
  });

  ruta('GET', '/recomendados', async ({ req }) => {
    const { s, c } = await cliente(req);
    const i = (await bd.leer('interesesCliente/' + s.uid)) || {};
    if (i.apagado) return { apagado: true, productos: [] };
    const pubs = (await recientes()).filter(p => p.autorTipo === 'vendedor' && p.uid !== s.uid && !(c.bloqueados || []).includes(p.autorId)).slice(0, 150);
    const ctx = await contexto(), lugar = lugarDe(c), vistos = new Set(), l = [];
    await Promise.all([inhabilitadas(''), precargar(pubs.map(p => p.uid), pubs.map(p => p.autorId))]);
    for (const pub of pubs) {
      const [u, autor, bajas] = await Promise.all([usuarioRW(pub.uid), perfilPorId(pub.autorId), inhabilitadas(pub.uid)]);
      if (!autor) continue;
      for (const x of pub.productos || []) {
        const k = pub.autorId + x.cat + x.id;
        if (vistos.has(k)) continue;
        vistos.add(k);
        const e = estadoProducto(ctx, u, pub.tienda, bajas, x);
        if (e.estado !== 'ok') continue;
        const pts = puntaje({ ...x, precio: e.precio }, i, lugar, autor);
        l.push({ pts, cerca: lugar && lugar.ciudadClave && lugar.ciudadClave === autor.ciudadClave ? 1 : 0, item: { publicacion: pub.id, tienda: pub.tienda, cat: x.cat, id: x.id, nombre: x.nombre, imagen: x.imagen, ...e, vendedor: tarjeta(autor, lugar) } });
      }
    }
    const con = l.filter(x => x.pts > 0).sort((a, b) => b.pts - a.pts);
    const elegidos = con.length ? con : l.sort((a, b) => b.cerca - a.cerca);
    const cats = Object.entries(i.categorias || {}).sort((a, b) => enfriar(b[1].p, b[1].t) - enfriar(a[1].p, a[1].t)).slice(0, 3).map(x => nombreCat(x[0]));
    return { personalizado: con.length > 0, intereses: cats, productos: elegidos.slice(0, 15).map(x => x.item) };
  });
  ruta('POST', '/intereses', async ({ req }) => {
    const { s } = await cliente(req), b = await cuerpo(req);
    if (b.borrar) await bd.borrar('interesesCliente/' + s.uid);
    if (b.apagado !== undefined) await bd.guardar('interesesCliente/' + s.uid, b.apagado ? { apagado: true, palabras: {}, categorias: {}, precio: 0 } : { apagado: false });
    return { ok: true };
  });

  ruta('POST', '/denuncias', async ({ req }) => {
    const { s } = await cliente(req), b = await cuerpo(req), pub = await pubPorId(b.publicacion);
    if (!pub || pub.estado === 'eliminada') falla(404, 'Esta publicación ya no existe');
    if (pub.uid === s.uid) falla(400, 'Es tu propia publicación');
    await limitar(s.uid, 'denunciar', 20);
    const producto = /^(p:[a-z0-9]{4,16}|r:[\w-]{1,60}:\d{1,12})$/.test(String(b.producto || '')) ? b.producto : null;
    if (!(await bd.crear(`denuncias/${pub.id}_${s.uid}`, { publicacion: pub.id, uid: s.uid, motivo: limpio(b.motivo, 300) || 'Sin detalle', ...(producto ? { producto } : {}), creadoEn: Date.now(), resuelta: false }))) return { ok: true, repetida: true };
    await bd.sumar('publicaciones/' + pub.id, { denuncias: 1 });
    if (num(pub.denuncias) + 1 >= DENUNCIAS_PARA_OCULTAR && pub.estado === 'activa' && !pub.revisada) { await bd.guardar('publicaciones/' + pub.id, { estado: 'revision' }); memo.borrar('recientes'); memo.borrar('datosVendedores'); }
    return { ok: true };
  });
  ruta('POST', '/bloqueos', async ({ req }) => {
    const { s, c, ruta: rutaCliente } = await cliente(req), b = await cuerpo(req);
    const pf = await perfilPorId(b.perfil);
    if (!pf || pf.uid === s.uid) falla(404, 'No encontramos este perfil');
    const l = new Set(c.bloqueados || []);
    if (b.bloquear === false) l.delete(pf.id); else l.add(pf.id);
    await bd.guardar(rutaCliente, { bloqueados: [...l].slice(-200) });
    return { bloqueado: l.has(pf.id) };
  });
  function soloAdmin(req) {
    const k = req.headers.get('X-Panel-Admin-Key') || '', real = env.PANEL_ADMIN_KEY || '';
    let dif = k.length ^ real.length;
    for (let i = 0; i < real.length; i++) dif |= real.charCodeAt(i) ^ (k.charCodeAt(i) || 0);
    if (!real || dif) falla(403, 'No autorizado');
  }
  ruta('GET', '/categorias', async () => {
    const ctx = await contexto();
    return { categorias: ['perfumes', 'calzados', 'belleza', 'indumentaria', 'lenceria', 'bazar', 'jugueteria', 'libreria', 'suplementos', 'electronicos', ...ctx.extras]
      .filter(c => !ctx.ocultas.includes(c)).map(c => ({ id: c, nombre: nombreCat(c) })) };
  });
  ruta('GET', '/admin/denuncias', async ({ req }) => {
    soloAdmin(req);
    const l = await bd.consultar('denuncias', { donde: { resuelta: false }, limite: 200 }), g = {};
    for (const d of l) (g[d.datos.publicacion] = g[d.datos.publicacion] || []).push(d.datos.motivo);
    const r = [];
    for (const [id, motivos] of Object.entries(g)) { const pub = await pubPorId(id); if (pub && pub.estado !== 'eliminada') r.push({ motivos, publicacion: await hidratar(pub) }); }
    return { denuncias: r };
  });
  ruta('POST', '/admin/publicaciones/:id', async ({ req, p }) => {
    soloAdmin(req);
    const b = await cuerpo(req), pub = await pubPorId(p.id);
    if (!pub) falla(404, 'No encontramos esta publicación');
    await bd.guardar('publicaciones/' + p.id, b.accion === 'ocultar' ? { estado: 'oculta' } : { estado: 'activa', denuncias: 0, revisada: true });
    const l = await bd.consultar('denuncias', { donde: { publicacion: p.id }, limite: 200 });
    await Promise.all(l.map(d => bd.guardar('denuncias/' + d.id, { resuelta: true })));
    memo.borrar('recientes'); memo.borrar('datosVendedores');
    return { ok: true };
  });

  async function atender(req, esperar) {
    const url = new URL(req.url);
    const fondo = p => { const q = Promise.resolve(p).catch(e => console.error('fondo:', e && e.message)); if (esperar) esperar(q); return q; };
    const origen = req.headers.get('Origin');
    const permitidos = String(env.ORIGENES || '').split(',').map(x => x.trim()).filter(Boolean).concat(ORIGENES_REVENDEWAYS, url.origin);
    const cab = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', Vary: 'Origin' };
    if (origen && permitidos.includes(origen)) Object.assign(cab, { 'Access-Control-Allow-Origin': origen, 'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Ubicacion, X-Panel-Admin-Key', 'Access-Control-Max-Age': '600' });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cab });
    const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: cab });
    try {
      if (bd.preparar) await bd.preparar();
      let existe = false;
      for (const r of rutas) {
        const m = url.pathname.match(r.re);
        if (!m) continue;
        existe = true;
        if (r.metodo !== req.method) continue;
        const salida = await r.fn({ req, p: m.groups || {}, q: url.searchParams, fondo });
        if (salida instanceof Response) { for (const [k, v] of Object.entries(cab)) if (k.startsWith('Access-Control') || k === 'Vary') salida.headers.set(k, v); return salida; }
        return json({ ok: true, ...salida });
      }
      return json({ ok: false, error: existe ? 'Método no permitido' : 'Ruta no encontrada' }, existe ? 405 : 404);
    } catch (e) {
      if (e instanceof ErrorApi) return json({ ok: false, error: e.message, ...e.extra }, e.status);
      console.error('Error en', req.method, url.pathname, e && e.stack);
      return json({ ok: false, error: 'Tuvimos un problema. Intentá de nuevo en unos segundos.' }, 500);
    }
  }
  const pesosAR = n => '$' + Math.round(num(n)).toLocaleString('es-AR');
  const fotoAbsoluta = (u, origen) => (!u ? '' : /^https:\/\//.test(u) ? u : String(u).startsWith('/fotos/') ? origen + u : '');
  async function imagenesDePublicacion(pub) {
    const h = await hidratar(pub, null);
    return [...(h.productos || []).map(x => x.imagen), ...(h.propios || []).flatMap(x => x.fotos || []), ...(h.fotos || [])].filter(Boolean);
  }
  async function vistaPrevia(camino, origen) {
    let m = /^\/p\/([\w-]{6,60})$/.exec(camino);
    if (m) {
      const pub = await pubPorId(m[1]);
      if (!pub || pub.estado !== 'activa') return null;
      const h = await hidratar(pub, null), a = h.autor || { nombre: '', apellido: '' }, quien = `${a.nombre || ''} ${a.apellido || ''}`.trim() || 'Wayshop';
      const prod = (h.productos || [])[0] || (h.propios || [])[0];
      const m2 = !!(prod && prod.servicio && prod.servicio.modo === 'm2');
      const titulo = h.combo ? `${h.combo.nombre} · ${pesosAR(h.combo.precio)}` : prod ? `${(h.propios || []).length > 1 && h.titulo ? h.titulo : prod.nombre}${prod.precio ? ' · ' + pesosAR(prod.precio) + (m2 ? ' por m²' : '') : ''}` : h.titulo || `Publicación de ${quien}`;
      const tj = await tarjetaDe('pub_' + pub.id);
      return { titulo, descripcion: limpio(h.texto, 200) || limpio(prod && prod.descripcion, 200) || (h.servicio ? `Servicio de ${quien} en Wayshop. Mirá el servicio y contratá directo.` : `Publicado por ${quien} en Wayshop. Mirá los detalles y comprá directo.`),
        imagen: fotoAbsoluta(tj || (await imagenesDePublicacion(pub))[0], origen), tarjeta: !!tj, url: origen + camino };
    }
    m = /^\/c\/([vc][a-z0-9]{6,20})$/.exec(camino);
    if (m) {
      const pf = await perfilPorId(m[1]);
      if (!pf || (pf.tipo === 'cliente' && pf.activo === false)) return null;
      const nombre = (await esteticaVisible(pf)).nombre || `Catálogo de ${`${pf.nombre || ''} ${pf.apellido || ''}`.trim()}`;
      const tj = await tarjetaDe('cat_' + pf.id);
      return { titulo: nombre, descripcion: `Mirá todos los productos de ${pf.nombre || 'este vendedor'} en Wayshop y comprá directo.`, imagen: fotoAbsoluta(tj || pf.foto, origen), tarjeta: !!tj, url: origen + camino };
    }
    m = /^\/u\/([vc][a-z0-9]{6,20})$/.exec(camino);
    if (m) {
      const pf = await perfilPorId(m[1]);
      if (!pf || (pf.tipo === 'cliente' && pf.activo === false)) return null;
      const quien = `${pf.nombre || ''} ${pf.apellido || ''}`.trim() || 'Wayshop';
      return { titulo: quien, descripcion: `${pf.ciudad ? pf.ciudad + ' · ' : ''}Mirá el perfil de ${pf.nombre || 'este emprendedor'} en Wayshop.`, imagen: fotoAbsoluta(pf.foto, origen), tarjeta: false, url: origen + camino };
    }
    m = /^\/t\/([vc][a-z0-9]{6,20})\/([\w-]{1,60})$/.exec(camino);
    if (m) {
      const pf = await perfilPorId(m[1]);
      if (!pf || pf.tipo !== 'vendedor') return null;
      const t = (await tiendasDe(pf.uid, await usuarioRW(pf.uid))).find(x => x.id === m[2] && !(pf.tiendasOcultas || []).includes(x.id));
      if (!t) return null;
      const tj = await tarjetaDe('tienda_' + pf.id + '_' + t.id);
      return { titulo: t.nombre, descripcion: `${t.categoria} · La tienda de ${pf.nombre} en Wayshop. Mirá sus productos y comprá directo.`, imagen: fotoAbsoluta(tj || pf.foto, origen), tarjeta: !!tj, url: origen + camino };
    }
    return null;
  }
  const IMAGEN_PERMITIDA = /^(\/fotos\/[\w./-]+|https:\/\/([a-z0-9-]+\.)*revendeways\.shop\/[^\s"'<>]+|https:\/\/raw\.githubusercontent\.com\/webpagina729-sys\/[^\s"'<>]+)$/i;
  ruta('GET', '/imagen', async ({ q }) => {
    let u = '';
    if (q.get('pub')) { const pub = await pubPorId(q.get('pub')); if (pub && pub.estado === 'activa') u = (await imagenesDePublicacion(pub))[Math.max(0, Math.min(8, num(q.get('i'))))] || ''; }
    else if (q.get('perfil')) { const pf = await perfilPorId(q.get('perfil')); u = (pf && pf.foto) || ''; }
    else if (q.get('src') && IMAGEN_PERMITIDA.test(q.get('src'))) u = q.get('src');
    if (!u) falla(404, 'Sin imagen');
    let cuerpo, tipo;
    if (String(u).startsWith('/fotos/')) {
      const o = deps.fotos && deps.fotos.leer ? await deps.fotos.leer(decodeURIComponent(u.slice(7))) : null;
      if (!o) falla(404, 'Sin imagen'); cuerpo = o.cuerpo; tipo = o.tipo;
    } else if (/^https:\/\//.test(u)) {
      const r = await fetch(u, { signal: AbortSignal.timeout(8000) }).catch(() => null);
      tipo = r && r.ok ? r.headers.get('Content-Type') || '' : '';
      if (!/^image\/(jpeg|png|webp|gif|avif)/.test(tipo) || num(r.headers.get('Content-Length')) > 8e6) falla(404, 'Sin imagen');
      cuerpo = r.body;
    } else falla(404, 'Sin imagen');
    return new Response(cuerpo, { headers: { 'Content-Type': tipo, 'Cache-Control': 'public, max-age=3600', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'" } });
  });
  async function objetoPropio(s, b) {
    if (b.pub) { const pub = await pubPorId(limpio(b.pub, 60)); if (!pub || pub.estado !== 'activa' || pub.uid !== s.uid) falla(403, 'Solo podés usar tus publicaciones'); return { clave: 'pub_' + pub.id, autorId: pub.autorId, tipo: 'pub', pub: pub.id }; }
    if (b.catalogo) { const pf = await perfilPorId(limpio(b.catalogo, 30)); if (!pf || pf.uid !== s.uid) falla(403, 'Solo podés usar tu catálogo'); return { clave: 'cat_' + pf.id, autorId: pf.id, tipo: 'catalogo', perfil: pf.id }; }
    if (b.tienda && b.vendedor) {
      const pf = await perfilPorId(limpio(b.vendedor, 30)); if (!pf || pf.uid !== s.uid || pf.tipo !== 'vendedor') falla(403, 'Solo podés usar tus tiendas');
      const t = (await tiendasDe(pf.uid, await usuarioRW(pf.uid))).find(x => x.id === limpio(b.tienda, 60)); if (!t) falla(404, 'No encontramos esa tienda');
      return { clave: 'tienda_' + pf.id + '_' + t.id, autorId: pf.id, tipo: 'tienda', perfil: pf.id, tienda: t.id, tiendaNombre: t.nombre };
    }
    falla(400, 'Elegí qué compartir');
  }
  async function imagenPropia(s, u) {
    if (env.DEMO && /^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(String(u || '')) && String(u).length < 3e6) return u;
    const m = /^\/fotos\/([vc][a-z0-9]{6,20})\/[\w.-]+\.(jpg|png|webp)$/.exec(String(u || ''));
    const pf = m && await perfilPorId(m[1]);
    if (!pf || pf.uid !== s.uid) falla(400, 'La imagen no es válida');
    return u;
  }
  ruta('POST', '/tarjetas', async ({ req }) => {
    const s = await sesion(req), b = await cuerpo(req), o = await objetoPropio(s, b), imagen = await imagenPropia(s, b.imagen);
    await limitar(s.uid, 'tarjetas', 60);
    await bd.guardar('tarjetasRed/' + o.clave, { imagen, uid: s.uid, creadoEn: Date.now() });
    return { guardada: true };
  });
  const tarjetaDe = async clave => { const t = await bd.leer('tarjetasRed/' + clave); return t && t.imagen ? t.imagen : ''; };

  const VIDA_HISTORIA = DIA;
  ruta('POST', '/historias', async ({ req }) => {
    const s = await sesion(req), b = await cuerpo(req), o = await objetoPropio(s, b), imagen = await imagenPropia(s, b.imagen);
    if (o.tipo === 'pub') { const pub = await pubPorId(o.pub); if (['cliente', 'experiencia'].includes(pub.tipo)) falla(400, 'Las historias son para publicaciones de venta'); }
    await limitar(s.uid, 'historias', 20);
    const id = idReciente();
    const h = { uid: s.uid, autorId: o.autorId, tipo: o.tipo, pub: o.pub || '', perfil: o.perfil || '', tienda: o.tienda || '', tiendaNombre: o.tiendaNombre || '', imagen, creadoEn: Date.now(), estado: 'activa', vistas: 0 };
    await bd.guardar('historiasRed/' + id, h);
    memo.borrar('historias');
    return { historia: { id, ...h } };
  });
  const historiasVivas = () => memo.usar('historias', 20 * 1000, async () => {
    const desde = Date.now() - VIDA_HISTORIA;
    return (await bd.consultar('historiasRed', { limite: 400 })).map(d => ({ id: d.id, ...d.datos })).filter(h => h.estado === 'activa' && num(h.creadoEn) > desde);
  });
  ruta('GET', '/historias', async ({ req }) => {
    const v = await visitante(req);
    let l = (await historiasVivas()).filter(h => !(v.bloqueados || []).includes(h.autorId));
    const vistas = v.s ? ((await bd.leer('historiasVistasRed/' + v.s.uid)) || {}).vistas || {} : {};
    await precargar([], l.map(h => h.autorId));
    const pts = await puntosParaVos(v, l.map(h => ({ autorId: h.autorId, creadoEn: h.creadoEn, interacciones: num(h.vistas) })));
    const grupos = new Map();
    for (const h of l.sort((a, b) => num(a.creadoEn) - num(b.creadoEn))) {
      const pf = await perfilPorId(h.autorId); if (!pf) continue;
      let pub = null;
      if (h.tipo === 'pub') { const p = await pubPorId(h.pub); if (!p || p.estado !== 'activa') continue; pub = await hidratar(p, v.lugar); }
      const g = grupos.get(h.autorId) || { autor: tarjeta(pf, v.lugar), mia: !!v.s && h.uid === v.s.uid, puntos: 0, historias: [] };
      g.puntos = Math.max(g.puntos, pts({ autorId: h.autorId, creadoEn: h.creadoEn, interacciones: num(h.vistas) }));
      g.historias.push({ id: h.id, imagen: h.imagen, creadoEn: h.creadoEn, tipo: h.tipo, pub, perfil: h.perfil, tienda: h.tienda, tiendaNombre: h.tiendaNombre, vista: !!vistas[h.id], ...(g.mia ? { vistas: num(h.vistas) } : {}) });
      grupos.set(h.autorId, g);
    }
    const lista = [...grupos.values()].map(g => ({ ...g, vistas: g.historias.every(x => x.vista) }));
    lista.sort((a, b) => (b.mia - a.mia) || (a.vistas - b.vistas) || (b.puntos - a.puntos));
    return { historias: lista.map(({ puntos, ...g }) => g) };
  });
  ruta('POST', '/historias/:id/vista', async ({ req, p }) => {
    const s = await sesion(req), h = /^[\w-]{6,60}$/.test(p.id) ? await bd.leer('historiasRed/' + p.id) : null;
    if (!h || h.estado !== 'activa') falla(404, 'Esta historia ya no está');
    const r = 'historiasVistasRed/' + s.uid, d = (await bd.leer(r)) || {}, m = d.vistas && typeof d.vistas === 'object' ? d.vistas : {};
    if (m[p.id]) return { vista: true };
    const limite = Date.now() - 2 * DIA;
    await bd.guardar(r, { vistas: { ...Object.fromEntries(Object.entries(m).filter(([, t]) => num(t) > limite)), [p.id]: Date.now() } });
    if (h.uid !== s.uid) { await bd.sumar('historiasRed/' + p.id, { vistas: 1 }); await sumarAfinidad(s.uid, h.autorId, 1); }
    memo.borrar('historias');
    return { vista: true };
  });
  ruta('DELETE', '/historias/:id', async ({ req, p }) => {
    const s = await sesion(req), h = /^[\w-]{6,60}$/.test(p.id) ? await bd.leer('historiasRed/' + p.id) : null;
    if (!h || h.estado !== 'activa') falla(404, 'Esta historia ya no está');
    if (h.uid !== s.uid) falla(403, 'Solo podés borrar tus historias');
    await bd.guardar('historiasRed/' + p.id, { estado: 'borrada' });
    memo.borrar('historias');
    return { borrada: true };
  });

  ruta('POST', '/publicaciones/:id/consulta-combo', async ({ req, p }) => {
    const { s, c } = await cliente(req), pub = await pubPorId(p.id);
    if (!pub || pub.estado !== 'activa' || pub.tipo !== 'combo') falla(404, 'Este combo ya no está disponible');
    const tel = await whatsappDelAutor(pub); if (!tel) falla(409, 'Este vendedor todavía no cargó su WhatsApp');
    await limitar(s.uid, 'consultaCombo', 30);
    const autor = await perfilPorId(pub.autorId), h = await hidratar(pub);
    const faltan = (h.productos || []).filter(x => x.estado !== 'ok').map(x => x.nombre);
    const msg = [`Hola ${autor ? primerNombre(autor.nombre) : ''}, soy ${primerNombre(c.nombre) || 'un cliente'} y vengo desde Wayshop.`.replace('Hola ,', 'Hola,'),
      `Me interesa tu combo "${h.combo ? h.combo.nombre : 'Combo'}", pero puede que un producto ya no esté en stock${faltan.length ? ` (${faltan.join(', ')})` : ''}.`,
      '¿Me contás qué tenés disponible? ¡Gracias!', `${DOMINIO_RED}/p/${pub.id}`].join('\n');
    await sumarAfinidad(s.uid, pub.autorId, 2);
    return { whatsapp: `https://wa.me/${tel}?text=${encodeURIComponent(msg)}` };
  });
  async function avisarPorConsulta(pub) {
    const ts = tokens(pub.texto || ''); if (!ts.length) return;
    const cats = new Set(ts.map(categoriaDePalabra).filter(Boolean).map(listaDeCat)), autor = await perfilPorId(pub.autorId);
    const cand = new Map(), sumar = (id, n) => cand.set(id, (cand.get(id) || 0) + n);
    for (const p of await recientes()) {
      if (p.tipo === 'cliente' || p.uid === pub.uid) continue;
      const pal = tokens([...(p.propios || []).flatMap(x => [x.nombre, ...(x.caracteristicas || [])]), ...(p.productos || []).map(x => x.nombre), p.titulo].join(' '));
      let n = 0; for (const t of ts) n += Math.max(0, ...pal.map(w => parecidas(t, w)));
      if ((p.productos || []).some(x => cats.has(listaDeCat(x.cat)))) n += 1;
      if (n >= 0.7) sumar(p.autorId, n);
    }
    if (cats.size) {
      const indice = await indiceTiendas(x => x), uids = indice.filter(([uid, , tt]) => uid !== pub.uid && tt.some(t => catsDeTienda(t).some(c => cats.has(listaDeCat(c))))).map(x => x[0]).slice(0, 200);
      const vinc = await bd.leerVarios(uids.map(u => 'vinculosRed/' + u));
      vinc.forEach(x => { if (x && x.vendedor) sumar(x.vendedor, 0.8); });
    }
    if (!cand.size) return;
    await precargar([], [...cand.keys()]);
    const dia = new Date(Date.now() - 3 * 60 * MIN).toISOString().slice(0, 10), l = [];
    for (const [id, pts] of cand) {
      const pf = await perfilPorId(id);
      if (!pf || pf.uid === pub.uid) continue;
      const d = autor ? km(autor, pf) : null, cerca = autor && autor.ciudadClave && autor.ciudadClave === pf.ciudadClave ? 0 : d === null ? 5000 : d;
      l.push({ pf, pts, cerca });
    }
    l.sort((a, b) => a.cerca - b.cerca || b.pts - a.pts);
    let enviados = 0;
    for (const { pf } of l) {
      if (enviados >= 15) break;
      const r = `limitesRed/${dia}_avisoConsulta_${pf.uid}`, c = await bd.leer(r);
      if (c && c.n >= 30) continue;
      await bd.sumar(r, { n: 1 });
      await avisar(pf.uid, pub.autorId, 'consulta_match', { pub: pub.id, titulo: limpio(pub.texto, 80) }, pub.id);
      enviados++;
    }
  }
  ruta('GET', '/sugeridos', async ({ req }) => {
    const v = await visitante(req);
    if (v.s) conUbicacion(v, req);
    const mios = v.s ? [v.c && v.c.perfilId, (await vinculo(v.s.uid)).vendedor].filter(Boolean) : [];
    const [af, int] = await Promise.all([afinidadDe(v.s && v.s.uid), v.s ? bd.leer('interesesCliente/' + v.s.uid).then(x => x || {}) : {}]);
    const pubs = (await recientes()).filter(p => p.tipo !== 'cliente' && !mios.includes(p.autorId) && !v.bloqueados.includes(p.autorId));
    await precargar([], pubs.map(p => p.autorId));
    const g = new Map();
    for (const p of pubs) {
      const x = g.get(p.autorId) || { fotos: [], pts: 0, n: 0, rubros: new Set() };
      const prods = p.propios ? p.propios.map(y => ({ nombre: y.nombre, imagen: (y.fotos || [])[0] })) : (p.productos || []).map(y => ({ nombre: y.nombre, imagen: y.imagen, cat: y.cat }));
      for (const y of prods) {
        if (y.imagen && x.fotos.length < 4 && !x.fotos.includes(y.imagen)) x.fotos.push(y.imagen);
        if (x.pts < 10) x.pts += Math.min(3, puntaje(y, int, null, null));
      }
      x.rubros.add(p.tienda ? nombreCat(p.tienda) : 'Productos propios');
      x.n++; g.set(p.autorId, x);
    }
    const l = [];
    for (const [id, x] of g) {
      const pf = await perfilPorId(id);
      if (!pf || !x.fotos.length) continue;
      const a = af[id], d = v.lugar ? km(v.lugar, pf) : null;
      const pts = Math.min(10, x.pts) + (a ? Math.min(10, enfriar(a.p, a.t)) : 0) + (v.lugar && v.lugar.ciudadClave && v.lugar.ciudadClave === pf.ciudadClave ? 3 : d !== null && d < 60 ? 2 : 0) + Math.min(2, x.n / 3);
      l.push({ pts, id, item: { vendedor: tarjeta(pf, v.lugar), fotos: x.fotos, publicaciones: x.n, rubros: [...x.rubros].slice(0, 2) } });
    }
    return { vendedores: l.sort((a, b) => b.pts - a.pts || (a.id < b.id ? -1 : 1)).slice(0, 8).map(x => x.item) };
  });
  ruta('POST', '/compartidos', async ({ req }) => {
    const v = await visitante(req), b = await cuerpo(req);
    if (!v.s) return { ok: true };
    const quien = v.c ? v.c.perfilId : (await vinculo(v.s.uid)).vendedor;
    if (!quien) return { ok: true };
    await limitar(v.s.uid, 'compartir', 100);
    if (b.publicacion) {
      const pub = await pubPorId(b.publicacion);
      if (!pub || pub.estado !== 'activa') return { ok: true };
      await Promise.all([sumarInteraccion(pub, v.s.uid, 'compartir', 3), sumarAfinidad(v.s.uid, pub.autorId, 3), avisar(pub.uid, quien, 'compartio_pub', { pub: pub.id, titulo: tituloPub(pub) }, pub.id)]);
    } else if (b.vendedor && b.tienda) {
      const pf = await perfilPorId(b.vendedor);
      if (!pf || pf.tipo !== 'vendedor') return { ok: true };
      const t = (await tiendasDe(pf.uid, await usuarioRW(pf.uid))).find(x => x.id === limpio(b.tienda, 60));
      if (!t) return { ok: true };
      await Promise.all([sumarAfinidad(v.s.uid, pf.id, 3), avisar(pf.uid, quien, 'compartio_tienda', { tienda: t.id, tiendaNombre: t.nombre, vendedor: pf.id }, pf.id + '_' + t.id)]);
    }
    return { ok: true };
  });
  ruta('GET', '/push/clave', async () => ({ clave: env.VAPID_PUBLIC_KEY || '' }));
  ruta('POST', '/push', async ({ req }) => {
    const s = await sesion(req), b = await cuerpo(req), k = (b && b.keys) || {};
    if (!endpointValido(b.endpoint) || !k.p256dh || !k.auth) falla(400, 'No se pudieron activar los avisos en este celular');
    await limitar(s.uid, 'push', 20);
    await bd.guardar('pushRed/' + (await idPush(String(b.endpoint))), { uid: s.uid, endpoint: String(b.endpoint), p256dh: limpio(k.p256dh, 200), auth: limpio(k.auth, 100), creadoEn: Date.now() });
    memo.borrar('tienePush:' + s.uid);
    return { ok: true };
  });
  ruta('DELETE', '/push', async ({ req }) => {
    const s = await sesion(req), b = await cuerpo(req), id = 'pushRed/' + (await idPush(String(b.endpoint || '')));
    const d = await bd.leer(id); if (d && d.uid === s.uid) await bd.borrar(id);
    return { ok: true };
  });
  ruta('GET', '/notificaciones', async ({ req }) => {
    const v = await miembro(req);
    const l = await bd.consultar('notificacionesRed', { donde: { uid: v.s.uid }, limite: 60 });
    await precargar([], l.map(d => d.datos.de));
    const notificaciones = [];
    for (const d of l) {
      const a = await perfilPorId(d.datos.de);
      if (!a || v.bloqueados.includes(a.id)) continue;
      const x = d.datos;
      if (x.oculta) continue;
      const anon = DESHECHOS.includes(x.accion) || x.accion === 'config_horario';
      notificaciones.push({ id: d.id, accion: x.accion, leida: !!x.leida, anulada: !!x.anulada, creadoEn: x.creadoEn, autor: anon ? { id: '', nombre: 'Un usuario', apellido: '', foto: '', tipo: 'cliente' } : tarjeta(a), pub: x.pub || '', titulo: x.titulo || '', tienda: x.tienda || '', tiendaNombre: x.tiendaNombre || '', vendedor: x.vendedor || '', texto: x.texto || '', estrellas: num(x.estrellas) || 0, compra: x.compra || '', ...(x.servicio ? { servicio: true } : {}), ...(x.calif ? { calif: true } : {}) });
    }
    return { notificaciones, sinLeer: notificaciones.filter(x => !x.leida && !x.anulada).length };
  });
  ruta('POST', '/notificaciones/ocultar', async ({ req }) => {
    const s = await sesion(req), b = await cuerpo(req);
    const ids = (Array.isArray(b.ids) ? b.ids : []).map(String).filter(x => /^\d{13}[a-z0-9]{6}$/.test(x)).slice(0, 30);
    if (!ids.length) falla(400, 'Indicá qué notificación ocultar');
    let n = 0;
    for (const id of ids) { const d = await bd.leer('notificacionesRed/' + id); if (d && d.uid === s.uid) { await bd.guardar('notificacionesRed/' + id, { oculta: true, leida: true, globo: false }); n++; } }
    return { ocultas: n };
  });
  ruta('POST', '/notificaciones/limpiar', async ({ req }) => {
    const s = await sesion(req);
    const l = await bd.consultar('notificacionesRed', { donde: { uid: s.uid }, limite: 200 });
    const anuladas = l.filter(d => d.datos.anulada);
    await Promise.all(anuladas.map(d => bd.borrar('notificacionesRed/' + d.id)));
    return { borradas: anuladas.length };
  });
  ruta('GET', '/notificaciones/cuantas', async ({ req }) => {
    const s = await sesion(req, false);
    if (!s) return { sinLeer: 0 };
    await revisarAprobadosRW(s.uid).catch(() => {});
    await recordarTurnosSeguido(); await recordarPlanesSeguido();
    const l = (await bd.consultar('notificacionesRed', { donde: { uid: s.uid, leida: false }, limite: 99 })).map(d => d.datos);
    const g = (await bd.consultar('notificacionesRed', { donde: { uid: s.uid, globo: true }, limite: 30 })).sort((a, b) => num(b.datos.creadoEn) - num(a.datos.creadoEn) || (b.id > a.id ? 1 : -1));
    await precargar([], g.map(d => d.datos.de));
    const globos = [];
    for (const d of g.slice(0, 5)) { const de = await perfilPorId(d.datos.de); globos.push({ id: d.id, accion: d.datos.accion, compra: d.datos.compra || '', titulo: d.datos.titulo || '', vendedor: de ? { nombre: primerNombre(de.nombre), foto: de.foto || '' } : null }); }
    const pc = await memo.usar('pc:' + s.uid, 60 * 1000, async () => porConfirmar(await comprasDe(s.uid)).length);
    return { sinLeer: l.length, pedidosNuevos: l.filter(x => ['pedido', 'consulta'].includes(x.accion)).length, comprasNuevas: g.length, globos, porConfirmar: pc, faltaHorario: await faltaHorario(s.uid) };
  });
  ruta('POST', '/notificaciones/leidas', async ({ req }) => {
    const s = await sesion(req);
    const l = await bd.consultar('notificacionesRed', { donde: { uid: s.uid, leida: false }, limite: 200 });
    await Promise.all(l.map(d => bd.guardar('notificacionesRed/' + d.id, { leida: true })));
    return { ok: true };
  });
  ruta('POST', '/perfil/:id/seguir', async ({ req, p }) => {
    const v = await miembro(req), pf = await perfilPorId(p.id);
    if (!pf || (pf.tipo === 'cliente' && pf.activo === false)) falla(404, 'No encontramos este perfil');
    if (pf.uid === v.s.uid) falla(400, 'No podés seguirte a vos mismo');
    const quien = await perfilQueActua(v, null), r = `seguidoresRed/${quien}_${pf.id}`;
    await limitar(v.s.uid, 'seguir', 200);
    let sigo;
    if (await bd.crear(r, { seguidor: quien, seguido: pf.id, uid: v.s.uid, creadoEn: Date.now() })) { await Promise.all([bd.sumar('perfilesPublicos/' + pf.id, { seguidores: 1 }), bd.sumar('perfilesPublicos/' + quien, { siguiendo: 1 })]); sigo = true; }
    else { await bd.borrar(r); await Promise.all([bd.sumar('perfilesPublicos/' + pf.id, { seguidores: -1 }), bd.sumar('perfilesPublicos/' + quien, { siguiendo: -1 })]); sigo = false; }
    memo.borrar('p:' + pf.id); memo.borrar('p:' + quien);
    if (sigo) await Promise.all([sumarAfinidad(v.s.uid, pf.id, 4), avisar(pf.uid, quien, 'seguir', {}, pf.id), rehecho(pf.uid, quien, 'dejo_seguir', pf.id)]);
    else { await anularAvisos(pf.uid, quien, ['seguir'], () => true, 'seguir_' + pf.id); await avisarDeshecho(pf.uid, quien, 'dejo_seguir', {}, pf.id); }
    return { sigo, seguidores: Math.max(0, num(pf.seguidores) + (sigo ? 1 : -1)) };
  });
  ruta('POST', '/perfil/:id/favorito', async ({ req, p }) => {
    const v = await miembro(req), pf = await perfilPorId(p.id);
    if (!pf || (pf.tipo === 'cliente' && pf.activo === false)) falla(404, 'No encontramos este perfil');
    if (pf.uid === v.s.uid) falla(400, 'Es tu propio perfil');
    const r = `favoritosRed/${v.s.uid}_${pf.id}`;
    if (await bd.leer(r)) { await bd.borrar(r); return { favorito: false }; }
    await limitar(v.s.uid, 'favorito', 200);
    await bd.guardar(r, { uid: v.s.uid, perfil: pf.id, creadoEn: Date.now() });
    await sumarAfinidad(v.s.uid, pf.id, 3);
    return { favorito: true };
  });
  ruta('GET', '/favoritos', async ({ req }) => {
    const v = await miembro(req);
    const ids = (await bd.consultar('favoritosRed', { donde: { uid: v.s.uid }, limite: 200 })).map(d => d.datos).sort((a, b) => b.creadoEn - a.creadoEn).map(d => d.perfil);
    await precargar([], ids);
    const perfiles = [];
    for (const id of ids) { const x = await perfilPorId(id); if (x && !v.bloqueados.includes(id)) perfiles.push(tarjeta(x, v.lugar)); }
    return { perfiles };
  });
  ruta('POST', '/perfil/:id/denunciar', async ({ req, p }) => {
    const v = await miembro(req), b = await cuerpo(req), pf = await perfilPorId(p.id);
    if (!pf) falla(404, 'No encontramos este perfil');
    if (pf.uid === v.s.uid) falla(400, 'Es tu propio perfil');
    await limitar(v.s.uid, 'denunciar', 20);
    const nueva = await bd.crear(`denunciasPerfil/${pf.id}_${v.s.uid}`, { perfil: pf.id, uid: v.s.uid, motivo: limpio(b.motivo, 300) || 'Sin detalle', creadoEn: Date.now(), resuelta: false });
    return nueva ? { ok: true } : { ok: true, repetida: true };
  });
  const ID_COM = /^\d{13}[a-z0-9]{6}$/;
  async function comentarioDePerfil(id, d, v, pf, mios) {
    const a = await perfilPorId(d.autorId);
    return { id, texto: d.texto, creadoEn: d.creadoEn, estrellas: num(d.estrellas) || 0, editado: !!d.editadoEn, responde: d.respondeA || '',
      menciona: d.menciona ? { id: d.menciona.id, nombre: d.menciona.nombre } : null,
      meGusta: Math.max(0, num(d.meGusta)), meGustaMio: !!(mios && mios.has(id)),
      autor: tarjeta(a, v.lugar) || { id: '', nombre: 'Usuario', apellido: '', tipo: 'cliente' },
      puedeBorrar: !!(v.s && (d.uid === v.s.uid || pf.uid === v.s.uid)) };
  }
  ruta('GET', '/perfil/:id/comentarios', async ({ req, p }) => {
    const v = await visitante(req), pf = await perfilPorId(p.id);
    if (!pf) falla(404, 'No encontramos este perfil');
    const l = (await bd.consultar('comentariosPerfilRed', { donde: { perfil: pf.id }, limite: 300 })).filter(d => d.datos.estado === 'activo' && !v.bloqueados.includes(d.datos.autorId))
      .sort((a, b) => b.datos.creadoEn - a.datos.creadoEn || (a.id < b.id ? 1 : -1)).slice(0, 100);
    await precargar([], l.map(d => d.datos.autorId));
    const quien = await perfilDeVisitante(v);
    const marcas = quien && l.length ? await bd.leerVarios(l.map(d => `meGustaComPRed/${d.id}_${quien}`)) : [];
    const mios = new Set(l.filter((d, i) => marcas[i]).map(d => d.id));
    const cant = Math.max(0, num(pf.calCant));
    return { comentarios: await Promise.all(l.map(d => comentarioDePerfil(d.id, d.datos, v, pf, mios))),
      promedio: cant ? Math.round(num(pf.calSuma) / cant * 10) / 10 : 0, cantidad: cant, yaCalifique: !!(v.s && l.some(d => d.datos.uid === v.s.uid && num(d.datos.estrellas))) };
  });
  ruta('POST', '/perfil/:id/comentarios', async ({ req, p }) => {
    const v = await miembro(req), b = await cuerpo(req), pf = await perfilPorId(p.id);
    if (!pf || (pf.tipo === 'cliente' && pf.activo === false)) falla(404, 'No encontramos este perfil');
    if (largo(b.texto) > COMENTARIO_MAX) falla(400, `El comentario puede tener hasta ${COMENTARIO_MAX} caracteres`);
    const texto = limpio(String(b.texto || '').replace(/\s+/g, ' '), COMENTARIO_MAX);
    if (!texto && (b.responde || !(num(b.estrellas) >= 1))) falla(400, 'Escribí tu comentario');
    const resp = b.responde && ID_COM.test(b.responde) ? await bd.leer('comentariosPerfilRed/' + b.responde) : null;
    if (b.responde && (!resp || resp.estado !== 'activo' || resp.perfil !== pf.id)) falla(404, 'El comentario que querés responder ya no existe');
    const estrellas = Math.floor(num(b.estrellas));
    if (!resp) {
      if (pf.uid === v.s.uid) falla(400, 'No podés calificarte a vos mismo');
      if (estrellas < 1 || estrellas > 5) falla(400, 'Elegí de 1 a 5 estrellas');
    }
    await limitar(v.s.uid, 'comentarPerfil', 50);
    const quien = await perfilQueActua(v, null), ahora = Date.now();
    if (!resp) {
      const previa = (await bd.consultar('comentariosPerfilRed', { donde: { perfil: pf.id, uid: v.s.uid }, limite: 50 })).find(d => d.datos.estado === 'activo' && num(d.datos.estrellas));
      if (previa) {
        const cambio = { texto, estrellas, editadoEn: ahora, autorId: quien };
        await bd.guardar('comentariosPerfilRed/' + previa.id, cambio);
        await bd.sumar('perfilesPublicos/' + pf.id, { calSuma: estrellas - num(previa.datos.estrellas) }); memo.borrar('p:' + pf.id);
        if (pf.uid !== v.s.uid) await avisar(pf.uid, quien, 'comentario_perfil', { texto: texto.slice(0, 80), estrellas });
        return { comentario: await comentarioDePerfil(previa.id, { ...previa.datos, ...cambio }, v, pf), actualizada: true };
      }
    }
    const id = idReciente();
    const d = { perfil: pf.id, uid: v.s.uid, autorId: quien, texto, creadoEn: ahora, estado: 'activo', meGusta: 0,
      ...(resp ? { respondeA: b.responde, menciona: { id: resp.autorId, nombre: ((await perfilPorId(resp.autorId)) || {}).nombre || '' } } : { estrellas }) };
    await bd.guardar('comentariosPerfilRed/' + id, d);
    await bd.sumar('perfilesPublicos/' + pf.id, resp ? { comentariosPerfil: 1 } : { comentariosPerfil: 1, calSuma: estrellas, calCant: 1 }); memo.borrar('p:' + pf.id);
    if (resp && resp.uid !== v.s.uid) await avisar(resp.uid, quien, 'respuesta_perfil', { texto: texto.slice(0, 80), vendedor: pf.id });
    else if (!resp && pf.uid !== v.s.uid) await avisar(pf.uid, quien, 'comentario_perfil', { texto: texto.slice(0, 80), estrellas });
    return { comentario: await comentarioDePerfil(id, d, v, pf) };
  });
  ruta('POST', '/perfil/comentarios/:id/megusta', async ({ req, p }) => {
    const v = await miembro(req), d = ID_COM.test(p.id) ? await bd.leer('comentariosPerfilRed/' + p.id) : null;
    if (!d || d.estado !== 'activo') falla(404, 'Este comentario ya no existe');
    await limitar(v.s.uid, 'megusta', 300);
    const quien = await perfilQueActua(v, null), r = `meGustaComPRed/${p.id}_${quien}`;
    let me;
    if (await bd.crear(r, { comentario: p.id, perfil: quien, uid: v.s.uid, creadoEn: Date.now() })) { await bd.sumar('comentariosPerfilRed/' + p.id, { meGusta: 1 }); me = true; }
    else { await bd.borrar(r); await bd.sumar('comentariosPerfilRed/' + p.id, { meGusta: -1 }); me = false; }
    if (me && d.uid !== v.s.uid) await Promise.all([avisar(d.uid, quien, 'megusta_com', { texto: limpio(d.texto, 80), vendedor: d.perfil, calif: true }, 'cp' + p.id), rehecho(d.uid, quien, 'quito_megusta', 'cp' + p.id)]);
    else if (!me && d.uid !== v.s.uid) { await anularAvisos(d.uid, quien, ['megusta_com'], x => x.calif && x.texto === limpio(d.texto, 80), 'megusta_com_cp' + p.id); await avisarDeshecho(d.uid, quien, 'quito_megusta', { vendedor: d.perfil }, 'cp' + p.id); }
    return { meGusta: me, total: Math.max(0, num(d.meGusta) + (me ? 1 : -1)) };
  });
  ruta('DELETE', '/perfil/comentarios/:id', async ({ req, p }) => {
    const s = await sesion(req), d = ID_COM.test(p.id) ? await bd.leer('comentariosPerfilRed/' + p.id) : null;
    if (!d || d.estado !== 'activo') falla(404, 'Este comentario ya no existe');
    const pf = await perfilPorId(d.perfil);
    if (d.uid !== s.uid && !(pf && pf.uid === s.uid)) falla(403, 'Solo podés borrar tus comentarios o los de tu perfil');
    await bd.guardar('comentariosPerfilRed/' + p.id, { estado: 'borrado', texto: '' });
    const est = num(d.estrellas);
    if (pf) { await bd.sumar('perfilesPublicos/' + pf.id, est ? { comentariosPerfil: -1, calSuma: -est, calCant: -1 } : { comentariosPerfil: -1 }); memo.borrar('p:' + pf.id); }
    if (pf && d.uid === s.uid && pf.uid !== s.uid && d.autorId) {
      const txt = String(d.texto || '').slice(0, 80);
      await anularAvisos(pf.uid, d.autorId, ['comentario_perfil'], x => x.texto === txt);
      if (d.respondeA) { const r0 = await bd.leer('comentariosPerfilRed/' + d.respondeA); if (r0 && r0.uid !== s.uid) await anularAvisos(r0.uid, d.autorId, ['respuesta_perfil'], x => x.texto === txt); }
      else await avisarDeshecho(pf.uid, d.autorId, est ? 'borro_calif' : 'borro_comentario', { vendedor: pf.id }, 'cp' + p.id);
    }
    return { borrado: true };
  });
  ruta('GET', '/megusta/quienes', async ({ req, q }) => {
    const v = await visitante(req), pub = q.get('pub') || '', obj = q.get('obj') || '';
    let docs;
    if (pub) { if (!/^\d{13}[a-z0-9]{6}$/.test(pub)) falla(400, 'Publicación inválida'); docs = await bd.consultar('meGustaRed', { donde: { publicacion: pub }, limite: 1000 }); }
    else if (/^(perfil|t|f)_[a-z0-9_-]{6,90}$/i.test(obj)) docs = await bd.consultar('meGustaObjRed', { donde: { objeto: obj }, limite: 1000 });
    else falla(400, 'Indicá qué me gusta querés ver');
    const l = docs.map(d => d.datos).filter(d => d.perfil && !v.bloqueados.includes(d.perfil)).sort((a, b) => num(b.creadoEn) - num(a.creadoEn));
    const ini = Math.max(0, num(q.get('desde'))), tanda = l.slice(ini, ini + 15);
    await precargar([], tanda.map(d => d.perfil));
    const personas = [];
    for (const d of tanda) { const pf = await perfilPorId(d.perfil); if (pf) personas.push(tarjeta(pf, v.lugar)); }
    return { total: l.length, personas, siguiente: ini + 15 < l.length ? ini + 15 : null };
  });
  ruta('GET', '/perfiles/fotos', async ({ q }) => {
    const ids = String(q.get('ids') || '').split(',').filter(x => /^[vc][a-z0-9]{6,20}$/.test(x)).slice(0, 60);
    await precargar([], ids);
    const fotos = {};
    for (const id of ids) { const pf = await perfilPorId(id); if (pf) fotos[id] = pf.foto || ''; }
    return { fotos };
  });
  ruta('GET', '/siguiendo', async ({ req, q }) => {
    const v = await visitante(req);
    const ids = String(q.get('perfiles') || '').split(',').filter(x => /^[vc][a-z0-9]{6,20}$/.test(x)).slice(0, 40);
    if (!v.s || !ids.length) return { sigo: [] };
    const mios = [v.c && v.c.perfilId, (await vinculo(v.s.uid)).vendedor].filter(Boolean);
    const docs = await bd.leerVarios(ids.flatMap(id => mios.map(m => `seguidoresRed/${m}_${id}`)));
    return { sigo: ids.filter((_, i) => mios.some((_, k) => !!docs[i * mios.length + k])) };
  });
  ruta('GET', '/perfil/:id/seguidores', async ({ req, p, q }) => {
    const v = await visitante(req), pf = await perfilPorId(p.id);
    if (!pf) falla(404, 'No encontramos este perfil');
    const siguiendo = q.get('tipo') === 'siguiendo';
    const l = await bd.consultar('seguidoresRed', { donde: siguiendo ? { seguidor: pf.id } : { seguido: pf.id }, limite: 200 });
    const ids = l.map(d => (siguiendo ? d.datos.seguido : d.datos.seguidor));
    await precargar([], ids);
    const perfiles = [];
    for (const id of ids) { const x = await perfilPorId(id); if (x && !v.bloqueados.includes(id)) perfiles.push(tarjeta(x, v.lugar)); }
    return { perfiles };
  });
  ruta('GET', '/perfil/:id/catalogos', async ({ req, p, q }) => {
    const v = await visitante(req), pf = await perfilPorId(p.id);
    if (!pf) falla(404, 'No encontramos este perfil');
    const vin = await vinculo(pf.uid), ids = [...new Set([vin.cliente, vin.vendedor, pf.id].filter(Boolean))], opciones = [];
    for (const id of ids) {
      const x = await perfilPorId(id); if (!x) continue;
      const pubs = (await bd.consultar('publicaciones', { donde: { autorId: id }, limite: 300 })).map(d => d.datos).filter(z => z.estado === 'activa' && z.tipo === 'venta');
      const n = pubs.reduce((s, z) => s + (z.propios || []).length, 0);
      if (n) opciones.push({ tipo: 'propios', perfil: id, nombre: (await esteticaVisible(x)).nombre || 'Catálogo de productos propios', productos: n });
    }
    const vend = vin.vendedor && await perfilPorId(vin.vendedor);
    if (vend) {
      const u = await usuarioRW(vend.uid), oc = vend.tiendasOcultas || [], actual = limpio(q.get('t'), 60);
      const ts = (await tiendasDe(vend.uid, u)).filter(x => x.activa && !oc.includes(x.id)).sort((a, b) => Number(b.id === actual) - Number(a.id === actual));
      const ctx = await contexto();
      const cuantos = t => productosDeTienda(ctx, u, t);
      for (const x of ts) opciones.push({ tipo: 'tienda', vendedor: vend.id, tienda: x.id, nombre: x.nombre, categoria: x.categoria, productos: cuantos(x.id) });
    }
    return { opciones };
  });
  const HEX = /^#[0-9A-Fa-f]{6}$/;
  async function misPerfiles(v) { return [v.c && v.c.perfilId, v.s && (await vinculo(v.s.uid)).vendedor].filter(Boolean); }
  ruta('PATCH', '/perfil/:id/estetica', async ({ req, p }) => {
    const v = await miembro(req), b = await cuerpo(req);
    if (!(await misPerfiles(v)).includes(p.id)) falla(403, 'Solo podés cambiar tu propio catálogo');
    await planDe(v.s.uid);
    const c = b.colores && typeof b.colores === 'object' ? b.colores : null, colores = {};
    if (c) for (const k of ['principal', 'pagina', 'fondo', 'contorno', 'nombre', 'precio', 'boton']) if (HEX.test(c[k] || '')) colores[k] = c[k].toUpperCase();
    const previa = ((await perfilPorId(p.id)) || {}).estetica || {};
    const portada = b.portada === undefined ? previa.portada || '' : fotosPropias([b.portada], p.id, 1)[0] || '';
    const estetica = { nombre: limpio(b.nombre, 60), colores: Object.keys(colores).length ? colores : null, ...(portada ? { portada } : {}) };
    await bd.guardar('perfilesPublicos/' + p.id, { estetica }); memo.borrar('p:' + p.id);
    return { estetica };
  });
  ruta('POST', '/vendedor/tiendas/visibilidad', async ({ req }) => {
    const { s, u } = await vendedor(req), b = await cuerpo(req), pf = await perfilVendedor(s.uid, u), t = limpio(b.tienda, 60);
    if (!(await tiendasDe(s.uid, u)).some(x => x.id === t)) falla(404, 'No encontramos esa tienda');
    const l = new Set(pf.tiendasOcultas || []); if (b.visible === false) l.add(t); else l.delete(t);
    await bd.guardar('perfilesPublicos/' + pf.id, { tiendasOcultas: [...l] }); memo.borrar('p:' + pf.id);
    for (const k of ['indiceTiendas', 'vendedores', 'sociedades']) memo.borrar(k);
    return { tienda: t, visible: !l.has(t) };
  });
  ruta('GET', '/panel', async ({ req }) => {
    const v = await miembro(req), mios = await misPerfiles(v);
    const pubs = (await Promise.all(mios.map(id => bd.consultar('publicaciones', { donde: { autorId: id }, limite: 300 })))).flat().map(d => ({ id: d.id, ...d.datos })).filter(x => ['activa', 'pausada', 'revision'].includes(x.estado));
    const ventas = pubs.filter(x => x.tipo !== 'cliente');
    const prods = ventas.flatMap(x => x.propios || []), avisos = await bd.consultar('notificacionesRed', { donde: { uid: v.s.uid }, limite: 500 });
    const cuenta = a => avisos.filter(d => a.includes(d.datos.accion)).length;
    return {
      perfiles: mios, esVendedorRW: esVendedor(await usuarioRW(v.s.uid)),
      numeros: { publicaciones: pubs.filter(x => x.estado === 'activa').length, pausadas: pubs.filter(x => x.estado === 'pausada').length, productos: prods.length + ventas.reduce((n, x) => n + (x.productos || []).length, 0),
        sinStock: prods.filter(x => x.agotado).length, meGusta: pubs.reduce((n, x) => n + Math.max(0, num(x.meGusta)), 0), comentarios: pubs.reduce((n, x) => n + Math.max(0, num(x.comentarios)), 0),
        consultas: cuenta(['consulta', 'pedido']), oportunidades: cuenta(['consulta_match']), compartidos: cuenta(['compartio_pub', 'compartio_tienda']) },
    };
  });
  const msDe = x => (typeof x === 'number' ? x : x && x.seconds ? x.seconds * 1000 : Date.parse(x) || 0);
  function pedidoRWNormal(raw) {
    const ep = String(raw.estadoAprobacion || raw.estadoPago || raw.estado || '').toLowerCase();
    const estado = ep.includes('aprobad') || ep.includes('pagado') || ep === 'entregado' ? 'pagado' : ep.includes('rechazad') || ep.includes('no_aprobad') || ep.includes('cancelad') ? 'cancelado' : 'pendiente';
    const prods = raw.productos || raw.items || [], cants = raw.cantidades || [], precios = raw.preciosIndividuales || raw.precios || [];
    const items = prods.length && typeof prods[0] === 'string'
      ? prods.map((nombre, i) => ({ nombre, cantidad: num(cants[i]) || 1, precio: num(precios[i]) }))
      : (Array.isArray(prods) ? prods : []).map((it, i) => ({ nombre: it.nombre || it.name || '—', cantidad: num(it.cantidad || it.qty || 1) || 1, precio: num(it.precioFinal ?? it.precioCliente ?? it.precio ?? precios[i] ?? 0) }));
    return { estado, items, total: items.reduce((n, it) => n + it.precio * it.cantidad, 0), fecha: msDe(raw.fechaCreacion) || msDe(raw.creadoEn) || fechaAR(raw.fecha),
      cliente: String(raw.telefono || `${raw.nombre || ''} ${raw.apellido || ''}`).trim().toLowerCase(), nombre: raw.nombre || '', apellido: raw.apellido || '' };
  }
  function ventasTiendaRW(raws, desde) {
    const l = raws.map(pedidoRWNormal), pag = l.filter(p => p.estado === 'pagado');
    const facturacion = pag.reduce((n, p) => n + p.total, 0), prod = new Map(), cli = new Map();
    for (const p of pag) {
      for (const it of p.items) prod.set(it.nombre, (prod.get(it.nombre) || 0) + it.cantidad);
      const k = p.cliente || 'sin-datos', c = cli.get(k) || { nombre: p.nombre, apellido: p.apellido, pedidos: 0, gastado: 0, primera: Infinity };
      c.pedidos++; c.gastado += p.total; c.primera = Math.min(c.primera, p.fecha || Infinity); cli.set(k, c);
    }
    const cs = [...cli.values()];
    return { porAprobar: l.filter(p => p.estado === 'pendiente').length, pagados: pag.length, facturacion, ticket: pag.length ? Math.round(facturacion / pag.length) : 0,
      unidades: pag.reduce((n, p) => n + p.items.reduce((m, it) => m + it.cantidad, 0), 0),
      masVendidos: [...prod.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([nombre, n]) => ({ nombre: limpio(nombre, 80), unidades: n })),
      clientes: { total: cs.length, recurrentes: cs.filter(c => c.pedidos > 1).length, nuevos: cs.filter(c => c.primera >= desde && c.primera !== Infinity).length,
        top: cs.sort((a, b) => b.gastado - a.gastado).slice(0, 5).map(c => ({ nombre: `${limpio(c.nombre, 30)} ${limpio(c.apellido, 30).slice(0, 1)}${c.apellido ? '.' : ''}`.trim() || 'Cliente', pedidos: c.pedidos, gastado: c.gastado })) } };
  }
  const fechaAR = s => { const m = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(String(s || '')); return m ? Date.UTC(+m[3], +m[2] - 1, +m[1]) + 3 * 3600 * 1000 : 0; };
  ruta('GET', '/panel/pedidos', async ({ req }) => {
    const v = await miembro(req), uid = v.s.uid;
    const docs = (await bd.consultar('consultasRed', { donde: { vendedorUid: uid }, limite: 300 })).sort((a, b) => num(b.datos.creadoEn) - num(a.datos.creadoEn)).slice(0, 150);
    const pubIds = [...new Set(docs.flatMap(d => [d.datos.publicacion, ...(d.datos.items || []).map(it => it.pub).filter(Boolean)]))];
    const pubs = new Map((await bd.leerVarios(pubIds.map(id => 'publicaciones/' + id))).map((p, i) => [pubIds[i], p]));
    const rw = (await bd.consultar('pedidosRed', { donde: { vendedorUid: uid }, limite: 150 })).filter(d => d.datos.estado === 'enviado');
    await precargar([], [...docs.map(d => d.datos.compradorPerfil), ...rw.map(d => d.datos.clientePerfil)].filter(Boolean));
    const pedidos = [];
    for (const d of docs) {
      const x = d.datos, p = pubs.get(x.publicacion), comp = x.compradorPerfil ? await perfilPorId(x.compradorPerfil) : null;
      const items = (x.items || []).map(it => { const pr = (((it.pub ? pubs.get(it.pub) : p) || {}).propios || []).find(y => y.pid === it.pid); return { nombre: pr ? pr.nombre : x.servicio ? 'Servicio' : 'Producto', variante: it.variante || '', cantidad: Math.max(1, num(it.cantidad)), precio: num(it.precio), ...(num(it.m2) ? { m2: num(it.m2) } : {}) }; });
      pedidos.push({ id: d.id, origen: 'wayshop', ...(x.servicio ? { servicio: true, turno: turnoPublico(x.turno), presupuesto: presupuestoPublico(x.presupuesto) } : {}), ...(x.entrega ? { entrega: x.entrega, pago: x.pago || '', envio: num(x.envio) } : {}), estado: await estadoConsulta(d.id, x), creadoEn: x.creadoEn, publicacion: x.publicacion, titulo: p ? tituloPub({ id: x.publicacion, ...p }) : '',
        items, total: x.servicio ? totalServicio(x, items) : items.reduce((n, it) => n + it.cantidad * it.precio, 0), comprador: comp ? tarjeta(comp, v.lugar) : null });
    }
    const leidos = await bd.leerVarios(rw.map(d => rutaPedidoRW(d.datos)));
    for (let i = 0; i < rw.length; i++) {
      const d = rw[i], x = d.datos, comp = x.clientePerfil ? await perfilPorId(x.clientePerfil) : null, est = await estadoPedidoRW(d.id, x, leidos[i]);
      pedidos.push({ id: 'r_' + d.id, origen: 'rw', estado: est, entrega: x.entrega || '', paso: x.paso || '', creadoEn: x.creadoEn, numero: x.numero || null, titulo: x.combo || '', items: (x.items || []).map(it => ({ nombre: it.nombre, variante: it.detalle || '', cantidad: num(it.cantidad) || 1, precio: num(it.precio) })),
        total: num(x.total), comprador: comp ? tarjeta(comp, v.lugar) : { id: '', nombre: x.clienteNombre || 'Cliente' } });
    }
    pedidos.sort((a, b) => num(b.creadoEn) - num(a.creadoEn));
    return { pedidos };
  });
  const borrarEstad = uid => [7, 15, 30, 90, 365].forEach(n => memo.borrar(`est:${uid}:${n}`));
  async function cambiarConsulta(v, id, nuevo) {
    const d = /^\d{13}[a-z0-9]{6}$/.test(id) ? await bd.leer('consultasRed/' + id) : null;
    if (!d || d.vendedorUid !== v.s.uid) falla(404, 'No encontramos este pedido');
    const ahora = await estadoConsulta(id, d);
    if ((d.servicio ? ['preparando', 'enviado', 'listo', 'terminado'] : ['confirmado', 'terminado']).includes(nuevo)) falla(400, d.servicio ? 'Elegí Confirmar o Descartar. El trabajo terminado lo confirma tu cliente.' : 'Elegí Preparando, Enviado o Descartar');
    if (nuevo === 'listo' && d.entrega !== 'retiro') falla(400, 'Elegí Preparando, Enviado o Descartar');
    if (nuevo === 'enviado' && d.entrega === 'retiro') falla(400, 'Este pedido lo retira tu cliente: elegí «Listo para retirar»');
    const permitido = { preparando: ['pendiente'], enviado: ['pendiente', 'preparando'], listo: ['pendiente', 'preparando'], confirmado: ['pendiente'], terminado: ['pendiente', 'confirmado'], descartado: ['pendiente', 'preparando', 'enviado', 'listo', 'confirmado'] }[nuevo];
    if (ahora === nuevo) return { estado: nuevo };
    if (!permitido.includes(ahora)) falla(409, ahora === 'anterior' ? 'Este pedido es anterior al panel de pedidos' : 'Este pedido ya no se puede cambiar');
    await bd.guardar('consultasRed/' + id, { estado: nuevo, [nuevo + 'En']: Date.now() });
    const pub = await pubPorId(d.publicacion);
    const AVISO = { preparando: 'compra_preparando', enviado: 'compra_enviada', listo: 'compra_lista', confirmado: 'compra_confirmada', terminado: 'compra_terminada' };
    if (nuevo !== 'descartado' && pub) await avisar(d.comprador, pub.autorId, AVISO[nuevo], { compra: 'w_' + id, pub: pub.id, titulo: tituloPub(pub), globo: true });
    let delivery = '';
    if (d.entrega === 'domicilio' && ahora === 'pendiente' && ['preparando', 'enviado'].includes(nuevo)) delivery = await pedidoAlDelivery(v.s.uid, 'wayshop', id, d.comprador, await itemsConsulta(d), (d.items || []).reduce((n, it) => n + num(it.precio) * Math.max(1, num(it.cantidad)), 0) + (d.pago === 'junto' ? num(d.envio) : 0));
    if (d.entrega === 'domicilio' && nuevo === 'enviado') await enviadoAlDelivery('wayshop', id);
    borrarEstad(v.s.uid);
    return { estado: nuevo, ...(delivery ? { delivery } : {}) };
  }
  ruta('POST', '/panel/pedidos/:id/aprobar', async ({ req, p }) => cambiarConsulta(await miembro(req), p.id, 'preparando'));
  ruta('POST', '/panel/pedidos/:id/estado', async ({ req, p }) => {
    const v = await miembro(req), b = await cuerpo(req);
    if (!['preparando', 'enviado', 'listo', 'confirmado', 'terminado', 'descartado'].includes(b.estado)) falla(400, 'Elegí Preparando, Enviado o Descartar');
    return cambiarConsulta(v, p.id, b.estado);
  });
  ruta('POST', '/panel/pedidos-rw/:id/:accion', async ({ req, p }) => {
    const v = await miembro(req), d = /^\d{13}[a-z0-9]{6}$/.test(p.id) ? await bd.leer('pedidosRed/' + p.id) : null;
    if (!d || d.vendedorUid !== v.s.uid || d.estado !== 'enviado') falla(404, 'No encontramos este pedido');
    if (p.accion === 'ir') { if (!d.vendedorVio) await bd.guardar('pedidosRed/' + p.id, { vendedorVio: Date.now() }); return { ok: true }; }
    if (['preparando', 'enviado', 'listo'].includes(p.accion)) return pasoRW(v, p.id, d, p.accion);
    if (p.accion !== 'aprobe') falla(404, 'Acción desconocida');
    await bd.guardar('pedidosRed/' + p.id, { vendedorAprobo: Date.now(), vendedorVio: d.vendedorVio || Date.now() });
    await avisarAprobadoRW(p.id, { ...d, vendedorAprobo: Date.now() });
    borrarEstad(v.s.uid);
    return { estado: 'aprobado' };
  });

  const PLAN_MENSUAL = 7790, PLAN_ANUAL = 71880, PLAN_ANUAL_MES = 5990, PRUEBA_DIAS = 30, GRACIA_DIAS = 30;
  const mesMas = t => { const d = new Date(t); d.setUTCMonth(d.getUTCMonth() + 1); return d.getTime(); };
  const tieneEstetica = pf => { const e = pf && pf.estetica; return !!(e && (e.nombre || e.portada || (e.colores && Object.keys(e.colores).length))); };
  async function planDe(uid) {
    let p = await bd.leer('planesRed/' + uid);
    if (p) return p;
    const c = await bd.leer('usuarioswayshop/' + uid), vin = await vinculo(uid);
    const pfs = (await Promise.all([c && c.perfilId, vin.vendedor].filter(Boolean).map(perfilPorId))).filter(Boolean);
    const [cs, ps] = await Promise.all([bd.consultar('consultasRed', { donde: { vendedorUid: uid, estado: 'entregado' }, limite: 1 }), bd.consultar('pedidosRed', { donde: { vendedorUid: uid, entregaMarcadaPor: 'cliente' }, limite: 1 })]);
    const ahora = Date.now();
    p = { creadoEn: ahora, ...(pfs.some(tieneEstetica) ? { graciaHasta: ahora + GRACIA_DIAS * DIA, avisar: true } : {}), ...(cs.length || ps.length ? { primeraVenta: ahora } : {}) };
    if (!(await bd.crear('planesRed/' + uid, p))) return (await bd.leer('planesRed/' + uid)) || p;
    if (p.graciaHasta) try { await empujar(uid, { titulo: '🎨 Tenés 30 días de gracia', texto: 'Tu Estética se sigue viendo 30 días. Con el Plan Pago la mantenés: tu marca, tus colores y tu portada.', enlace: '/redsocial#/panel/plan', tag: 'ws-plan' }); } catch (_) {}
    return p;
  }
  function estadoPlan(p, ahora = Date.now()) {
    if (num(p.activoHasta) > ahora) return 'activo';
    if (num(p.pruebaHasta) > ahora) return 'prueba';
    if (num(p.graciaHasta) > ahora) return 'gracia';
    return p.activoHasta || p.pruebaHasta || p.graciaHasta ? 'vencido' : 'gratis';
  }
  const planPermite = uid => (uid ? memo.usar('plan:' + uid, 5 * MIN, async () => ['activo', 'prueba', 'gracia'].includes(estadoPlan(await planDe(uid)))) : Promise.resolve(false));
  async function esteticaVisible(pf) { return pf && pf.estetica && (await planPermite(pf.uid)) ? pf.estetica : {}; }
  function planPublico(p) {
    const ahora = Date.now(), estado = estadoPlan(p, ahora);
    const hasta = estado === 'activo' ? num(p.activoHasta) : estado === 'prueba' ? num(p.pruebaHasta) : estado === 'gracia' ? num(p.graciaHasta) : 0;
    return { estado, hasta, dias: hasta ? Math.max(0, Math.ceil((hasta - ahora) / DIA)) : 0, tipo: estado === 'activo' ? p.tipo || '' : '', debito: !!(p.preapproval && p.debito === 'activo'),
      prueba: { habilitada: !!p.primeraVenta, usada: !!p.pruebaHasta }, permite: ['activo', 'prueba', 'gracia'].includes(estado),
      precios: { mensual: PLAN_MENSUAL, anual: PLAN_ANUAL, anualMes: PLAN_ANUAL_MES }, pagosListos: !!env.MP_ACCESS_TOKEN };
  }
  async function guardarPlan(uid, cambios) { await bd.guardar('planesRed/' + uid, { ...cambios, actualizado: Date.now() }); memo.borrar('plan:' + uid); }
  ruta('GET', '/plan', async ({ req }) => { const v = await miembro(req); return { plan: planPublico(await planDe(v.s.uid)) }; });
  ruta('POST', '/plan/prueba', async ({ req }) => {
    const v = await miembro(req), p = await planDe(v.s.uid);
    if (!p.primeraVenta) falla(409, 'Hacé tu primera venta en Wayshop y se habilitan tus 30 días gratis sin cargar tus datos de tarjeta');
    if (p.pruebaHasta) falla(409, 'Ya usaste tus 30 días gratis');
    const tel = await whatsappDeCuenta(v.s.uid);
    if (tel && !(await bd.crear('pruebasRed/' + tel, { uid: v.s.uid, creadoEn: Date.now() }))) { const ya = await bd.leer('pruebasRed/' + tel); if (ya && ya.uid !== v.s.uid) falla(409, 'Ya se usaron los 30 días gratis con este número de WhatsApp'); }
    await guardarPlan(v.s.uid, { pruebaHasta: Date.now() + PRUEBA_DIAS * DIA, avisar: true });
    return { plan: planPublico(await planDe(v.s.uid)) };
  });
  ruta('POST', '/plan/pagar', async ({ req }) => {
    const v = await miembro(req), b = await cuerpo(req), p = await planDe(v.s.uid);
    if (!env.MP_ACCESS_TOKEN) falla(503, 'Los pagos todavía no están habilitados. Probá más tarde.');
    if (!['mensual', 'anual'].includes(b.tipo)) falla(400, 'Elegí mensual o anual');
    if (p.preapproval && p.debito === 'activo') falla(409, 'Ya tenés el débito automático mensual activo');
    await limitar(v.s.uid, 'planPagar', 10);
    const volver = `${DOMINIO_RED}/redsocial?plan=volvio#/panel`;
    if (b.tipo === 'mensual') {
      const email = String(b.email || v.s.email || '').trim().toLowerCase();
      if (!/^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(email)) falla(400, 'Escribí el correo de tu cuenta de Mercado Pago', { campo: 'email' });
      const r = await deps.mp('POST', '/preapproval', { reason: 'Wayshop Plan Pago mensual', external_reference: 'ws_mensual_' + v.s.uid, payer_email: email, back_url: volver, status: 'pending',
        auto_recurring: { frequency: 1, frequency_type: 'months', transaction_amount: PLAN_MENSUAL, currency_id: 'ARS' } }).catch(errorMP);
      await guardarPlan(v.s.uid, { preapproval: limpio(r.id, 80), debito: 'pendiente' });
      await bd.guardar('pagosMPRed/pre_' + limpio(r.id, 80), { uid: v.s.uid, creadoEn: Date.now() });
      return { url: r.init_point };
    }
    const r = await deps.mp('POST', '/checkout/preferences', { items: [{ id: 'plan_anual', title: 'Wayshop Plan Pago anual', quantity: 1, unit_price: PLAN_ANUAL, currency_id: 'ARS' }],
      external_reference: 'ws_anual_' + v.s.uid, back_urls: { success: volver, pending: volver, failure: volver }, auto_return: 'approved',
      notification_url: `${new URL(req.url).origin}/api/pagos/mp`, ...(v.s.email ? { payer: { email: v.s.email } } : {}) }).catch(errorMP);
    return { url: r.init_point };
  });
  ruta('POST', '/plan/cancelar', async ({ req }) => {
    const v = await miembro(req), p = await planDe(v.s.uid);
    if (!p.preapproval || p.debito !== 'activo') falla(409, 'No tenés débito automático activo');
    await deps.mp('PUT', '/preapproval/' + encodeURIComponent(p.preapproval), { status: 'cancelled' }).catch(errorMP);
    await guardarPlan(v.s.uid, { debito: 'cancelado' });
    return { plan: planPublico(await planDe(v.s.uid)) };
  });
  function errorMP(e) { console.warn('mercado pago:', e && e.message); falla(502, 'No pudimos conectar con Mercado Pago. Probá de nuevo en un rato.'); }
  async function firmaMPOk(req, dataId) {
    const sec = env.MP_WEBHOOK_SECRET || '', h = req.headers.get('x-signature') || '', rid = req.headers.get('x-request-id') || '';
    if (!sec || !h) return false;
    const partes = Object.fromEntries(h.split(',').map(x => x.trim().split('=').map(y => y.trim())));
    if (!partes.ts || !partes.v1) return false;
    const manifiesto = `${dataId ? `id:${dataId};` : ''}${rid ? `request-id:${rid};` : ''}ts:${partes.ts};`;
    const clave = await crypto.subtle.importKey('raw', new TextEncoder().encode(sec), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const hex = [...new Uint8Array(await crypto.subtle.sign('HMAC', clave, new TextEncoder().encode(manifiesto)))].map(b => b.toString(16).padStart(2, '0')).join('');
    let dif = hex.length ^ partes.v1.length; for (let i = 0; i < hex.length; i++) dif |= hex.charCodeAt(i) ^ (partes.v1.charCodeAt(i) || 0);
    return dif === 0;
  }
  const uidDeReferencia = (ref, tipo) => { const m = new RegExp(`^ws_${tipo}_([\\w-]{1,128})$`).exec(String(ref || '')); return m ? m[1] : ''; };
  ruta('POST', '/pagos/mp', async ({ req, q }) => {
    const b = await cuerpo(req).catch(() => ({}));
    const tipo = String(b.type || b.topic || q.get('type') || q.get('topic') || '');
    let dataId = String(q.get('data.id') || (b.data && b.data.id) || q.get('id') || '');
    if (/^[a-zA-Z0-9]+$/.test(dataId)) dataId = dataId.toLowerCase();
    if (!dataId || !(await firmaMPOk(req, dataId))) falla(401, 'Firma inválida');
    if (tipo === 'payment') {
      const pago = await deps.mp('GET', '/v1/payments/' + encodeURIComponent(dataId));
      if (['refunded', 'charged_back', 'cancelled'].includes(pago.status)) { await revertirPago(String(pago.id)); return { ok: true }; }
      const uid = uidDeReferencia(pago.external_reference, 'anual');
      if (!uid || pago.status !== 'approved' || pago.currency_id !== 'ARS' || Math.round(num(pago.transaction_amount)) < PLAN_ANUAL) return { ok: true };
      const p = await planDe(uid), desde = Math.max(Date.now(), num(p.activoHasta), num(p.pruebaHasta));
      if (!(await bd.crear('pagosMPRed/pay_' + limpio(String(pago.id), 80), { uid, tipo: 'anual', dias: 365, base: desde, antes: num(p.activoHasta), monto: num(pago.transaction_amount), creadoEn: Date.now() }))) { console.warn('plan: aviso repetido del pago', pago.id); return { ok: true }; }
      await guardarPlan(uid, { tipo: 'anual', activoHasta: desde + 365 * DIA, ultimoPago: Date.now(), avisar: true });
      try { await empujar(uid, { titulo: '✅ Tu Plan Pago está activo', texto: 'Pagaste el año completo. Tu Estética ya se ve en tu catálogo.', enlace: '/redsocial#/panel', tag: 'ws-plan' }); } catch (_) {}
      return { ok: true };
    }
    if (tipo === 'subscription_preapproval' || tipo === 'preapproval') {
      const pre = await deps.mp('GET', '/preapproval/' + encodeURIComponent(dataId));
      const uid = uidDeReferencia(pre.external_reference, 'mensual'); if (!uid) return { ok: true };
      const p = await planDe(uid);
      if (p.preapproval && p.preapproval !== String(pre.id)) return { ok: true };
      const ar = pre.auto_recurring || {};
      if (Math.round(num(ar.transaction_amount)) !== PLAN_MENSUAL || ar.currency_id !== 'ARS' || num(ar.frequency) !== 1 || ar.frequency_type !== 'months') { console.warn('plan: suscripción con otros datos', pre.id); return { ok: true }; }
      if (pre.status === 'authorized') {
        const cortesia = !p.cortesiaUsada && !(num(p.activoHasta) > Date.now());
        await guardarPlan(uid, { preapproval: String(pre.id), debito: 'activo', tipo: 'mensual', ...(cortesia ? { activoHasta: Date.now() + 2 * DIA, cortesiaUsada: true, cortesiaHasta: Date.now() + 2 * DIA } : {}) });
        try { await empujar(uid, { titulo: '✅ Débito automático activado', texto: 'Tu Plan Pago mensual está activo. Tu Estética ya se ve en tu catálogo.', enlace: '/redsocial#/panel', tag: 'ws-plan' }); } catch (_) {}
      } else if (['cancelled', 'paused'].includes(pre.status)) await guardarPlan(uid, { debito: pre.status === 'paused' ? 'pausado' : 'cancelado' });
      return { ok: true };
    }
    if (tipo === 'subscription_authorized_payment' || tipo === 'authorized_payment') {
      const ap = await deps.mp('GET', '/authorized_payments/' + encodeURIComponent(dataId));
      const reg = await bd.leer('pagosMPRed/pre_' + limpio(String(ap.preapproval_id || ''), 80)); if (!reg) return { ok: true };
      const pst = (ap.payment && ap.payment.status) || '';
      if (['refunded', 'charged_back', 'cancelled'].includes(pst)) { await revertirPago(String(ap.payment.id)); return { ok: true }; }
      const aprobado = pst === 'approved' && Math.round(num(ap.transaction_amount)) >= PLAN_MENSUAL && (!ap.currency_id || ap.currency_id === 'ARS');
      if (aprobado) {
        if (!(await bd.crear('pagosMPRed/ap_' + limpio(String(ap.id), 80), { uid: reg.uid, tipo: 'mensual', monto: num(ap.transaction_amount), creadoEn: Date.now() }))) { console.warn('plan: aviso repetido del cobro', ap.id); return { ok: true }; }
        const p = await planDe(reg.uid);
        const pagado = num(p.activoHasta) > Date.now() && !(num(p.cortesiaHasta) && num(p.activoHasta) <= num(p.cortesiaHasta)) ? num(p.activoHasta) : Date.now();
        const hasta = mesMas(pagado) + DIA;
        await bd.guardar('pagosMPRed/pay_' + limpio(String(ap.payment.id), 80), { uid: reg.uid, tipo: 'mensual', dias: Math.round((hasta - pagado) / DIA), base: pagado, antes: pagado > Date.now() ? pagado : 0, creadoEn: Date.now() });
        await guardarPlan(reg.uid, { tipo: 'mensual', debito: 'activo', activoHasta: hasta, cortesiaHasta: 0, ultimoPago: Date.now(), avisar: true });
      } else if (['rejected', 'cancelled'].includes((ap.payment && ap.payment.status) || ap.status)) {
        if (await bd.crear('pagosMPRed/apx_' + limpio(String(ap.id), 80), { uid: reg.uid, creadoEn: Date.now() }))
          try { await empujar(reg.uid, { titulo: '⚠️ No pudimos cobrar tu Plan Pago', texto: 'Revisá la tarjeta en Mercado Pago para que tu Estética siga visible.', enlace: '/redsocial#/panel', tag: 'ws-plan' }); } catch (_) {}
      }
      return { ok: true };
    }
    return { ok: true };
  });
  async function revertirPago(idPago) {
    const k = 'pagosMPRed/pay_' + limpio(idPago, 80), reg = await bd.leer(k);
    if (!reg || reg.revertido) return;
    await bd.guardar(k, { revertido: Date.now() });
    const p = await planDe(reg.uid);
    let hasta = num(p.activoHasta) - num(reg.dias) * DIA;
    if (hasta <= num(reg.base) + 1000) hasta = num(reg.antes);
    await guardarPlan(reg.uid, { activoHasta: Math.max(0, hasta) });
    try { await empujar(reg.uid, { titulo: '⚠️ Se devolvió un pago del Plan Pago', texto: 'Mercado Pago nos avisó una devolución o un desconocimiento del pago: se descontaron esos días de tu plan.', enlace: '/redsocial#/panel/plan', tag: 'ws-plan' }); } catch (_) {}
  }
  async function whatsappDeCuenta(uid) {
    const c = await bd.leer('usuarioswayshop/' + uid), u = c && c.whatsapp ? null : await usuarioRW(uid);
    const crudo = String((c && c.whatsapp) || (u && (u.whatsappRevendedor || u.telefono)) || ''), t = whatsappAR(crudo) || crudo.replace(/\D/g, '');
    return t.length >= 8 ? t : '';
  }
  async function primeraVenta(uid, clientePerfil, compradorUid) {
    if (!uid || !compradorUid || compradorUid === uid) return;
    const p = await planDe(uid);
    if (p.primeraVenta) return;
    const comp = await bd.leer('usuarioswayshop/' + compradorUid);
    if (!comp || Date.now() - num(comp.creadoEn) < 3 * DIA) return;
    const [tv, tc] = await Promise.all([whatsappDeCuenta(uid), whatsappDeCuenta(compradorUid)]);
    if (tv && tc && tv === tc) return;
    await guardarPlan(uid, { primeraVenta: Date.now() });
    await avisar(uid, clientePerfil, 'plan_prueba', {}, uid);
  }
  async function recordarPlanes() {
    const ahora = Date.now(); let n = 0;
    for (const d of await bd.consultar('planesRed', { donde: { avisar: true }, limite: 500 })) {
      const p = d.datos, est = estadoPlan(p, ahora);
      const hasta = est === 'prueba' ? num(p.pruebaHasta) : est === 'gracia' ? num(p.graciaHasta) : est === 'activo' && p.tipo === 'anual' ? num(p.activoHasta) : 0;
      if (!hasta) { if (!['activo'].includes(est)) await bd.guardar('planesRed/' + d.id, { avisar: false }); continue; }
      if (ahora < hasta - 3 * DIA) continue;
      if (!(await bd.crear(`avisosRed/plan3_${d.id}_${hasta}`, { creadoEn: ahora }))) continue;
      const que = est === 'prueba' ? 'tu prueba gratis' : est === 'gracia' ? 'tu período de gracia' : 'tu Plan Pago anual';
      try { await empujar(d.id, { titulo: '⏳ Tu Plan Pago vence pronto', texto: `En ${Math.max(1, Math.ceil((hasta - ahora) / DIA))} días termina ${que}. Después tu catálogo vuelve a la estética original de Wayshop.`, enlace: '/redsocial#/panel', tag: 'ws-plan' }); n++; } catch (_) {}
    }
    return n;
  }
  const recordarPlanesSeguido = () => memo.usar('recPlanes', 60 * MIN, () => recordarPlanes().catch(e => { console.warn('plan:', e && e.message); return 0; }));

  const BASE_DELIVERY = env.URL_DELIVERY || 'https://enviosadomicilio.revendeways.shop';
  const fotoDelivery = f => (typeof f === 'string' && f.startsWith('/fotos/') ? BASE_DELIVERY + f : '');
  const deliveryPublico = d => (d ? { id: limpio(d.id, 40), nombre: limpio(d.nombre, 80) || 'Delivery', foto: fotoDelivery(d.foto), ciudad: limpio(d.ciudad, 60), vehiculo: limpio(d.vehiculo, 30), bio: limpio(d.bio, 300),
    horario: [d.turnosTexto, d.horarioTexto].map(x => limpio(x, 80)).filter(Boolean).join(' · '), estrellas: num(d.estrellas), calificaciones: num(d.calificaciones), entregas: num(d.entregas), tiempoMin: num(d.tiempoMin),
    pendientes: num(d.pendientes), noLlegaron: num(d.noLlegaron), negocios: num(d.negocios), alta: num(d.alta), completo: d.completo !== false } : null);
  const vinculoDe = g => ({ estado: g.estado, precioViaje: num(g.precioViaje), vence: num(g.vence), delivery: g.deliveryId ? { id: g.deliveryId, nombre: g.deliveryNombre || 'Delivery', foto: g.deliveryFoto || '' } : null });
  const errorDelivery = e => falla(e && e.sinConexion ? 503 : e && e.status >= 400 && e.status < 500 ? e.status : 502,
    e && e.sinConexion ? 'Delivery Ways todavía no está conectado. Probá más tarde.' : e && e.status >= 400 && e.status < 500 ? e.message : 'No pudimos conectar con Delivery Ways. Probá de nuevo en un rato.');
  async function envioDe(uid) {
    const g = uid ? await bd.leer('deliveryRed/' + uid) : null;
    return g && ['activo', 'pendiente'].includes(g.estado) && num(g.precioViaje) > 0 ? num(g.precioViaje) : 0;
  }
  ruta('GET', '/envio', async ({ req, q }) => {
    await visitante(req);
    const pf = await perfilPorId(limpio(q.get('vendedor'), 40));
    return { precio: pf ? await envioDe(pf.uid) : 0 };
  });
  async function negocioDelivery(v) {
    const uid = v.s.uid, c = v.c, pid = (c && c.perfilId) || (await vinculo(uid)).vendedor || '', pf = pid ? await perfilPorId(pid) : null;
    const u = c ? null : await usuarioRW(uid), f = c || u || {};
    const ciudad = limpio(f.ciudad || (pf && pf.ciudad), 60);
    if (!ciudad) falla(400, 'Completá tu ciudad en tu perfil para buscar delivery', { completarCiudad: true });
    return { negocioId: uid, negocioUid: uid, negocioNombre: limpio(pf ? `${pf.nombre || ''} ${pf.apellido || ''}` : `${f.nombre || ''} ${f.apellido || ''}`, 80) || 'Negocio de Wayshop',
      negocioCiudad: ciudad, negocioProvincia: limpio(f.provincia || (pf && pf.provincia), 60), negocioTelefono: String((c ? c.whatsapp : u && (u.whatsappRevendedor || u.telefono)) || ''),
      negocioDireccion: limpio(f.direccion, 160), ciudadClave: (c && c.ciudadClave) || (pf && pf.ciudadClave) || '' };
  }
  ruta('GET', '/delivery/mio', async ({ req }) => {
    const v = await miembro(req), uid = v.s.uid;
    let r;
    try { r = await deps.delivery('/interno/negocio/' + encodeURIComponent(uid)); }
    catch (e) { const g = await bd.leer('deliveryRed/' + uid); return { vinculo: g && g.estado ? vinculoDe(g) : null, sinConexion: true }; }
    const x = r && r.vinculo;
    if (!x) { await bd.borrar('deliveryRed/' + uid); return { vinculo: null }; }
    const d = x.delivery, g = { ...((await bd.leer('deliveryRed/' + uid)) || {}), estado: x.estado === 'activo' ? 'activo' : 'pendiente', vinculoId: limpio(x.id, 60), precioViaje: num(x.precioViaje), vence: num(x.vence),
      ...(d ? { deliveryId: limpio(d.id, 40), deliveryNombre: limpio(d.nombre, 80), deliveryFoto: fotoDelivery(d.foto) } : {}) };
    await bd.guardar('deliveryRed/' + uid, g);
    return { vinculo: { ...vinculoDe(g), ...(d ? { delivery: deliveryPublico(d) } : {}) } };
  });
  ruta('POST', '/delivery/buscar', async ({ req }) => {
    const v = await miembro(req), n = await negocioDelivery(v);
    await limitar(v.s.uid, 'buscarDelivery', 60);
    const r = await deps.delivery('/interno/buscar', { ciudad: n.negocioCiudad, horarios: turnosDeHorario(await horarioDe(v.s.uid)) }).catch(errorDelivery);
    return { ciudad: n.negocioCiudad, deliverys: (r.deliverys || []).slice(0, 30).map(deliveryPublico) };
  });
  ruta('GET', '/delivery/info/:id', async ({ req, p }) => {
    await miembro(req);
    if (!/^[\w-]{4,40}$/.test(p.id)) falla(404, 'Ese delivery ya no está disponible');
    const r = await deps.delivery('/interno/delivery/' + encodeURIComponent(p.id)).catch(errorDelivery);
    return { delivery: deliveryPublico(r.delivery), calificaciones: (r.calificaciones || []).slice(0, 20).map(c => ({ negocio: limpio(c.negocio, 80), estrellas: num(c.estrellas), texto: limpio(c.texto, 300), creado: num(c.creado) })) };
  });
  ruta('POST', '/delivery/contratar', async ({ req }) => {
    const v = await miembro(req), b = await cuerpo(req), { ciudadClave, ...negocio } = await negocioDelivery(v);
    const deliveryId = limpio(b.deliveryId, 40), precio = Math.round(num(b.precioViaje));
    if (!/^[\w-]{4,40}$/.test(deliveryId)) falla(400, 'Elegí un delivery');
    if (precio < 500 || precio > 100000) falla(400, 'Poné el precio del viaje (entre $500 y $100.000).', { campo: 'precio' });
    await limitar(v.s.uid, 'contratarDelivery', 20);
    const f = await deps.delivery('/interno/delivery/' + encodeURIComponent(deliveryId)).catch(errorDelivery), d = f.delivery || {};
    const r = await deps.delivery('/interno/vinculo', { ...negocio, deliveryId, precioViaje: precio }).catch(errorDelivery);
    const g = { estado: 'pendiente', vinculoId: limpio(r.vinculoId, 60), precioViaje: precio, vence: num(r.vence), deliveryId, deliveryNombre: limpio(d.nombre, 80), deliveryFoto: fotoDelivery(d.foto), ciudadClave, en: Date.now() };
    await bd.guardar('deliveryRed/' + v.s.uid, g);
    const nom = primerNombre(d.nombre);
    const msg = [`¡Hola${nom ? ' ' + nom : ''}! 👋 Soy ${negocio.negocioNombre}, de Wayshop.`,
      `Te quiero sumar como delivery de mi negocio en ${negocio.negocioCiudad}, a ${pesosAR(precio)} por viaje.`,
      `Entrá a tu panel de Delivery Ways para ver la solicitud: ${limpio(r.enlace, 200) || BASE_DELIVERY}`,
      `Código para aceptarla: ${limpio(r.codigo, 8)}`, '¡Gracias! Cualquier cosa me escribís 🛵'].join('\n');
    const tel = whatsappAR(r.telefono) || String(r.telefono || '').replace(/\D/g, '');
    return { vinculo: vinculoDe(g), whatsapp: `https://wa.me/${tel}?text=${encodeURIComponent(msg)}` };
  });
  ruta('POST', '/delivery/quitar', async ({ req }) => {
    const v = await miembro(req);
    await deps.delivery('/interno/desvincular', { negocioId: v.s.uid }).catch(errorDelivery);
    await bd.borrar('deliveryRed/' + v.s.uid);
    return { ok: true };
  });
  function claveDeliveryOk(req) {
    const k = req.headers.get('X-Clave-Delivery') || '', real = env.CLAVE_DELIVERY || '';
    if (!real) return false;
    let dif = k.length ^ real.length;
    for (let i = 0; i < real.length; i++) dif |= real.charCodeAt(i) ^ (k.charCodeAt(i) || 0);
    return dif === 0;
  }
  ruta('POST', '/interno/delivery/vinculo', async ({ req }) => {
    if (!claveDeliveryOk(req)) falla(401, 'No autorizado');
    const b = await cuerpo(req), uid = limpio(b.negocioId, 60);
    if (!/^[\w-]{1,60}$/.test(uid)) falla(400, 'Falta el negocio');
    const g = await bd.leer('deliveryRed/' + uid);
    if (!g || (g.vinculoId && b.vinculoId && g.vinculoId !== limpio(b.vinculoId, 60))) return { ok: true };
    if (b.estado === 'activo') {
      const nombre = limpio(b.deliveryNombre, 80) || g.deliveryNombre || 'Tu delivery';
      await bd.guardar('deliveryRed/' + uid, { estado: 'activo', deliveryId: limpio(b.deliveryId, 40) || g.deliveryId || '', deliveryNombre: nombre, en: Date.now() });
      try { await empujar(uid, { titulo: '🛵 Tu delivery aceptó', texto: `${nombre} ya hace los envíos de tu negocio.`, enlace: '/redsocial#/yo', tag: 'ws-delivery' }); } catch (_) {}
    } else await bd.borrar('deliveryRed/' + uid);
    return { ok: true };
  });
  ruta('POST', '/interno/delivery/estado', async ({ req }) => {
    if (!claveDeliveryOk(req)) falla(401, 'No autorizado');
    const b = await cuerpo(req), ext = limpio(b.externo, 80), estado = b.estado === 'entregado' ? 'entregado' : b.estado === 'en_camino' ? 'en_camino' : '';
    if (!/^\d{13}[a-z0-9]{6}$/.test(ext) || !estado) return { ok: true };
    const rw = b.origen === 'rw', ruta2 = (rw ? 'pedidosRed/' : 'consultasRed/') + ext, d = await bd.leer(ruta2);
    if (!d) return { ok: true };
    await bd.guardar(ruta2, { deliveryEstado: estado, deliveryEn: Date.now() });
    const cli = rw ? d.clienteUid : d.comprador;
    if (estado === 'entregado' && cli) try { await empujar(cli, { titulo: '🛵 Tu pedido llegó', texto: 'El delivery lo marcó como entregado. Confirmá en Mis compras que lo recibiste.', enlace: '/redsocial#/compras', tag: 'ws-entregado-' + ext }); } catch (_) {}
    return { ok: true };
  });
  async function pedidoAlDelivery(uid, origen, externo, clienteUid, items, total) {
    try {
      if (!(await bd.leer('deliveryRed/' + uid))) return 'sin';
      const { c } = await datosClienteRed(clienteUid);
      if (!c) return 'sin';
      const r = await deps.delivery('/interno/pedido', { negocioId: uid, origen, externo, total: Math.round(num(total)), preparandoEn: Date.now(),
        cliente: { nombre: limpio(`${c.nombre || ''} ${c.apellido || ''}`, 80), telefono: String(c.whatsapp || ''), direccion: limpio(c.direccion, 160), referencia: limpio(c.direccionAlternativa, 160), ciudad: limpio(c.ciudad, 60) },
        items: items.slice(0, 40).map(it => ({ nombre: limpio(it.nombre, 100), cantidad: Math.max(1, num(it.cantidad)) })) });
      return r.enEspera ? 'espera' : 'avisado';
    } catch (e) { console.warn('delivery, pedido:', e && e.message); return e && e.datos && (e.datos.sinDelivery || e.datos.otraCiudad) ? 'sin' : 'error'; }
  }
  async function enviadoAlDelivery(origen, externo) {
    try { await deps.delivery('/interno/enviado', { origen, externo }); } catch (e) { if (!(e && e.status === 404)) console.warn('delivery, enviado:', e && e.message); }
  }
  async function noLlegoAlDelivery(origen, externo) {
    try { await deps.delivery('/interno/no-llego', { origen, externo }); } catch (e) { console.warn('delivery, no llegó:', e && e.message); }
  }
  async function itemsConsulta(d) {
    const ids = [...new Set([d.publicacion, ...(d.items || []).map(it => it.pub).filter(Boolean)])];
    const ps = new Map((await bd.leerVarios(ids.map(x => 'publicaciones/' + x))).map((p, i) => [ids[i], p]));
    return (d.items || []).map(it => { const pr = ((ps.get(it.pub || d.publicacion) || {}).propios || []).find(y => y.pid === it.pid); return { nombre: (pr ? pr.nombre : 'Producto') + (it.variante ? ` (${it.variante})` : ''), cantidad: Math.max(1, num(it.cantidad)) }; });
  }
  async function pasoRW(v, id, d, paso) {
    const est = await estadoPedidoRW(id, d);
    if (est !== 'aprobado') falla(409, est === 'entregado' ? 'Este pedido ya fue entregado' : ['recibido', 'contactara'].includes(est) ? 'Primero aprobá el pedido en tu panel de Revende Ways' : 'Este pedido ya no se puede cambiar');
    const dom = d.entrega !== 'retiro';
    if (paso === 'listo' && dom) falla(400, 'Este pedido va a domicilio: elegí «Enviado»');
    if (paso === 'enviado' && !dom) falla(400, 'Este pedido lo retira tu cliente: elegí «Listo para retirar»');
    const orden = ['', 'preparando', dom ? 'enviado' : 'listo'];
    if (orden.indexOf(d.paso || '') >= orden.indexOf(paso)) return { estado: 'aprobado', paso: d.paso };
    await bd.guardar('pedidosRed/' + id, { paso, [paso + 'En']: Date.now() });
    let delivery = '';
    if (dom && !d.paso) delivery = await pedidoAlDelivery(v.s.uid, 'rw', id, d.clienteUid, (d.items || []).map(it => ({ nombre: it.nombre + (it.detalle ? ` (${it.detalle})` : ''), cantidad: it.cantidad })), d.total);
    if (dom && paso === 'enviado') await enviadoAlDelivery('rw', id);
    if (d.clienteUid) await avisar(d.clienteUid, d.vendedorPerfil, { preparando: 'compra_preparando', enviado: 'compra_enviada', listo: 'compra_lista' }[paso], { compra: 'r_' + id, pub: d.publicacion || '', titulo: d.combo || '', globo: true });
    borrarEstad(v.s.uid);
    return { estado: 'aprobado', paso, delivery };
  }

  const dosCifras = n => String(n).padStart(2, '0');
  const fechaTurno = t => { const d = horaAR(t); return `el ${DIAS_SEM[d.getUTCDay()]} ${d.getUTCDate()}/${d.getUTCMonth() + 1} a las ${dosCifras(d.getUTCHours())}:${dosCifras(d.getUTCMinutes())}`; };
  const turnoPublico = tu => (tu && tu.t ? { t: tu.t, estado: tu.estado, cuando: fechaTurno(tu.t) } : null);
  const presupuestoPublico = x => (x && x.monto ? { monto: x.monto, nota: x.nota || '', estado: x.estado } : null);
  const totalServicio = (x, items) => (x.presupuesto && x.presupuesto.estado === 'aceptado' ? num(x.presupuesto.monto) : items.reduce((n, it) => n + it.cantidad * it.precio, 0));
  async function servicioDelVendedor(v, id) {
    const d = /^\d{13}[a-z0-9]{6}$/.test(id) ? await bd.leer('consultasRed/' + id) : null;
    if (!d || d.vendedorUid !== v.s.uid || !d.servicio) falla(404, 'No encontramos esta contratación');
    return d;
  }
  async function servicioDelCliente(s, idc) {
    const m = /^w_(\d{13}[a-z0-9]{6})$/.exec(idc), d = m ? await bd.leer('consultasRed/' + m[1]) : null;
    if (!d || d.comprador !== s.uid || !d.servicio) falla(404, 'No encontramos esta contratación');
    return [m[1], d];
  }
  ruta('POST', '/panel/pedidos/:id/presupuesto', async ({ req, p }) => {
    const v = await miembro(req), b = await cuerpo(req), d = await servicioDelVendedor(v, p.id), est = await estadoConsulta(p.id, d);
    if (!['pendiente', 'confirmado'].includes(est)) falla(409, 'Esta contratación ya no se puede cambiar');
    if (d.presupuesto && d.presupuesto.estado === 'aceptado') falla(409, 'Tu cliente ya aceptó el presupuesto');
    const monto = Math.round(num(b.monto));
    if (!(monto >= 100 && monto <= 100000000)) falla(400, 'Poné el monto del presupuesto', { campo: 'monto' });
    const nota = limpio(b.nota, 300);
    await limitar(v.s.uid, 'presupuesto', 60);
    await bd.guardar('consultasRed/' + p.id, { presupuesto: { monto, nota, estado: 'enviado', en: Date.now() } });
    const pub = await pubPorId(d.publicacion);
    if (pub) await avisar(d.comprador, pub.autorId, 'compra_presupuesto', { compra: 'w_' + p.id, pub: pub.id, titulo: tituloPub(pub), monto, globo: true });
    borrarEstad(v.s.uid);
    return { presupuesto: { monto, nota, estado: 'enviado' } };
  });
  ruta('POST', '/panel/pedidos/:id/turno', async ({ req, p }) => {
    const v = await miembro(req), b = await cuerpo(req), d = await servicioDelVendedor(v, p.id), est = await estadoConsulta(p.id, d);
    if (est !== 'confirmado') falla(409, est === 'pendiente' ? 'Primero confirmá la contratación' : 'Esta contratación ya no se puede cambiar');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b.fecha || '') || !/^([01]\d|2[0-3]):[0-5]\d$/.test(b.hora || '')) falla(400, 'Elegí el día y la hora del turno', { campo: 'fecha' });
    const t = Date.parse(`${b.fecha}T${b.hora}:00-03:00`);
    if (!isFinite(t) || t < Date.now() + 30 * MIN) falla(400, 'Elegí un día y una hora de acá en adelante (con al menos media hora de anticipación)', { campo: 'fecha' });
    if (t > Date.now() + 120 * DIA) falla(400, 'Elegí un día dentro de los próximos 4 meses', { campo: 'fecha' });
    const h = await horarioDe(v.s.uid);
    if (h && !h.pendiente && !abiertoAhora(h, t)) falla(400, `Ese horario está fuera de tu disponibilidad horaria (${textoHorario(h)}).`, { campo: 'hora' });
    await limitar(v.s.uid, 'turno', 60);
    await bd.guardar('consultasRed/' + p.id, { turno: { t, estado: 'propuesto', en: Date.now() }, recordar: false, rec24: 0, rec30: 0 });
    const pub = await pubPorId(d.publicacion);
    if (pub) await avisar(d.comprador, pub.autorId, 'compra_turno', { compra: 'w_' + p.id, pub: pub.id, titulo: tituloPub(pub), cuando: fechaTurno(t), globo: true });
    return { turno: turnoPublico({ t, estado: 'propuesto' }) };
  });
  ruta('POST', '/compras/:id/presupuesto', async ({ req, p }) => {
    const { s, c } = await cliente(req), b = await cuerpo(req), [id, d] = await servicioDelCliente(s, p.id);
    if (!d.presupuesto || d.presupuesto.estado !== 'enviado') falla(409, 'Este presupuesto ya fue respondido');
    const acepta = b.acepta === true;
    await bd.guardar('consultasRed/' + id, { presupuesto: { ...d.presupuesto, estado: acepta ? 'aceptado' : 'rechazado', respondido: Date.now() } });
    await avisar(d.vendedorUid, c.perfilId, acepta ? 'serv_presupuesto_ok' : 'serv_presupuesto_no', { compra: p.id, monto: d.presupuesto.monto, servicio: true });
    borrarEstad(d.vendedorUid);
    return { presupuesto: presupuestoPublico({ ...d.presupuesto, estado: acepta ? 'aceptado' : 'rechazado' }) };
  });
  ruta('POST', '/compras/:id/turno', async ({ req, p }) => {
    const { s, c } = await cliente(req), b = await cuerpo(req), [id, d] = await servicioDelCliente(s, p.id);
    if (!d.turno || d.turno.estado !== 'propuesto') falla(409, 'Este turno ya fue respondido');
    const acepta = b.acepta === true, tu = { ...d.turno, estado: acepta ? 'aceptado' : 'rechazado', respondido: Date.now() };
    await bd.guardar('consultasRed/' + id, { turno: tu, recordar: acepta });
    await avisar(d.vendedorUid, c.perfilId, acepta ? 'serv_turno_ok' : 'serv_turno_no', { compra: p.id, cuando: fechaTurno(d.turno.t), servicio: true });
    return { turno: turnoPublico(tu) };
  });
  async function recordarTurnos() {
    const l = await bd.consultar('consultasRed', { donde: { recordar: true }, limite: 300 }), ahora = Date.now();
    let n = 0;
    for (const x of l) {
      const d = x.datos, tu = d.turno || {};
      if (tu.estado !== 'aceptado' || FINALES.includes(d.estado) || !tu.t) { await bd.guardar('consultasRed/' + x.id, { recordar: false }); continue; }
      const pub = await pubPorId(d.publicacion), cuando = fechaTurno(tu.t), cambios = {};
      const dos = async (cual, clave) => {
        const extra = { compra: 'w_' + x.id, pub: d.publicacion, titulo: pub ? tituloPub(pub) : '', cuando, servicio: true };
        if (pub) await avisar(d.comprador, pub.autorId, 'compra_turno_' + cual, { ...extra, globo: true }, x.id + clave);
        if (d.compradorPerfil) await avisar(d.vendedorUid, d.compradorPerfil, 'serv_turno_' + cual, extra, x.id + clave);
        n++;
      };
      if (!d.rec24 && ahora >= tu.t - DIA && ahora < tu.t - 60 * MIN) { cambios.rec24 = ahora; await dos('manana', '_24'); }
      if (!d.rec30 && ahora >= tu.t - 30 * MIN && ahora < tu.t + 15 * MIN) { cambios.rec30 = ahora; await dos('30', '_30'); }
      if (ahora >= tu.t + 15 * MIN || cambios.rec30 || d.rec30) cambios.recordar = false;
      if (Object.keys(cambios).length) await bd.guardar('consultasRed/' + x.id, cambios);
    }
    return n;
  }
  const recordarTurnosSeguido = () => memo.usar('recTurnos', MIN, () => recordarTurnos().catch(e => { console.warn('recordatorios:', e && e.message); return 0; }));

  const FINALES = ['entregado', 'descartado', 'anulado', 'no_llego', 'cancelado', 'rechazado', 'sin_confirmar', 'anterior'];
  const ACCIONES_COMPRA = ['compra_preparando', 'compra_enviada', 'compra_lista', 'compra_aprobada', 'compra_confirmada', 'compra_terminada', 'compra_presupuesto', 'compra_turno', 'compra_turno_manana', 'compra_turno_30'];
  async function estadoConsulta(id, x) {
    let e = x.estado === 'aprobado' ? 'preparando' : x.estado;
    if (!['pendiente', 'preparando', 'enviado', 'listo', 'confirmado', 'terminado', 'entregado', 'descartado', 'anulado', 'no_llego'].includes(e)) return 'anterior';
    if (e === 'pendiente' && Date.now() - num(x.creadoEn) > 7 * DIA) { e = 'anulado'; await bd.guardar('consultasRed/' + id, { estado: 'anulado', anuladoEn: Date.now() }); }
    return e;
  }
  async function estadoPedidoRW(id, d, leido) {
    if (d.noLlego) return 'no_llego';
    const sit = await situacion(d, leido);
    if (sit === 'entregado' || sit === 'cancelado') return sit;
    if (sit === 'aprobado' || d.vendedorAprobo) return 'aprobado';
    if (sit !== 'pendiente') return sit;
    if (!d.vendedorVio && Date.now() - num(d.creadoEn) > 7 * DIA) return 'anulado';
    return d.vendedorVio ? 'contactara' : 'recibido';
  }
  async function avisarAprobadoRW(id, d) {
    if (d.avisadoAprobado || !d.clienteUid) return;
    if (!(await bd.crear(`avisosRed/compra_aprobada_${id}`, { creadoEn: Date.now() }))) return;
    await bd.guardar('pedidosRed/' + id, { avisadoAprobado: Date.now() });
    await avisar(d.clienteUid, d.vendedorPerfil, 'compra_aprobada', { compra: 'r_' + id, pub: d.publicacion || '', titulo: d.combo || '', globo: true });
  }
  async function revisarAprobadosRW(clienteUid) {
    return memo.usar('rwap:' + clienteUid, 60 * 1000, async () => {
      const l = (await bd.consultar('pedidosRed', { donde: { clienteUid }, limite: 40 })).filter(d => d.datos.estado === 'enviado' && !d.datos.avisadoAprobado && !d.datos.entregadoEn);
      if (!l.length) return 0;
      const leidos = await bd.leerVarios(l.map(d => rutaPedidoRW(d.datos)));
      for (let i = 0; i < l.length; i++) if ((await situacion(l[i].datos, leidos[i])) === 'aprobado') await avisarAprobadoRW(l[i].id, l[i].datos);
      return l.length;
    });
  }
  async function anotarCliente(vendedorUid, vendedorPerfil, clienteUid, clientePerfil) {
    const r = `clientesVendedorRed/${vendedorPerfil}_${clienteUid}`;
    await bd.guardar(r, { vendedorUid, vendedorPerfil, clienteUid, clientePerfil, ultima: Date.now() });
    await bd.sumar(r, { compras: 1 });
  }
  async function comprasDe(uid) {
    const [cs, ps] = await Promise.all([bd.consultar('consultasRed', { donde: { comprador: uid }, limite: 60 }), bd.consultar('pedidosRed', { donde: { clienteUid: uid }, limite: 60 })]);
    const pubIds = [...new Set(cs.flatMap(d => [d.datos.publicacion, ...(d.datos.items || []).map(it => it.pub).filter(Boolean)]))];
    const pubs = new Map((await bd.leerVarios(pubIds.map(id => 'publicaciones/' + id))).map((p, i) => [pubIds[i], p]));
    const rw = ps.filter(d => d.datos.estado === 'enviado'), leidos = await bd.leerVarios(rw.map(d => rutaPedidoRW(d.datos)));
    await precargar([], [...cs.map(d => (pubs.get(d.datos.publicacion) || {}).autorId), ...rw.map(d => d.datos.vendedorPerfil)].filter(Boolean));
    const l = [];
    for (const d of cs) {
      const x = d.datos, p = pubs.get(x.publicacion), vend = p ? await perfilPorId(p.autorId) : null;
      const items = (x.items || []).map(it => { const pr = (((it.pub ? pubs.get(it.pub) : p) || {}).propios || []).find(y => y.pid === it.pid); return { nombre: pr ? pr.nombre : x.servicio ? 'Servicio' : 'Producto', imagen: pr ? (pr.fotos || [])[0] || '' : '', detalle: [it.variante, num(it.m2) ? `${String(num(it.m2)).replace('.', ',')} m²` : ''].filter(Boolean).join(' · '), cantidad: Math.max(1, num(it.cantidad)), precio: num(it.precio) }; });
      l.push({ id: 'w_' + d.id, origen: 'wayshop', ...(x.servicio ? { servicio: true, turno: turnoPublico(x.turno), presupuesto: presupuestoPublico(x.presupuesto) } : {}), ...(x.entrega ? { entrega: x.entrega, pago: x.pago || '', envio: num(x.envio) } : {}), estado: await estadoConsulta(d.id, x), creadoEn: x.creadoEn, vendedor: vend ? tarjeta(vend) : null, items, total: x.servicio ? totalServicio(x, items) : items.reduce((n, it) => n + it.cantidad * it.precio, 0), publicacion: x.publicacion });
    }
    for (let i = 0; i < rw.length; i++) {
      const d = rw[i], x = d.datos, vend = await perfilPorId(x.vendedorPerfil), est = await estadoPedidoRW(d.id, x, leidos[i]);
      if (est === 'aprobado') await avisarAprobadoRW(d.id, x);
      l.push({ id: 'r_' + d.id, origen: 'rw', estado: est === 'aprobado' && ['preparando', 'enviado', 'listo'].includes(x.paso) ? x.paso : est, creadoEn: x.creadoEn, numero: x.numero || null, vendedor: vend ? tarjeta(vend) : null, items: x.items || [], total: num(x.total), entrega: x.entrega, calificado: x.calificado || 0, publicacion: x.publicacion || '' });
    }
    return l.sort((a, b) => num(b.creadoEn) - num(a.creadoEn));
  }
  const MEDIA_HORA = 30 * 60 * 1000;
  const INICIO_CIRCUITO = Date.UTC(2026, 11, 30, 3);
  const turnoPasado = x => !!(x.turno && x.turno.estado === 'aceptado' && Date.now() >= num(x.turno.t) + MEDIA_HORA);
  const porConfirmar = l => l.filter(x => !FINALES.includes(x.estado) && (!x.servicio || x.estado === 'terminado' || (x.estado === 'confirmado' && turnoPasado(x))) && num(x.creadoEn) >= INICIO_CIRCUITO && Date.now() - num(x.creadoEn) >= MEDIA_HORA);
  async function sinComprasSinConfirmar(uid) {
    const p = porConfirmar(await comprasDe(uid));
    if (p.length) falla(409, 'Antes de comprar de nuevo, contanos si recibiste tu compra.', { confirmarCompras: true });
  }
  ruta('GET', '/mis-compras', async ({ req }) => {
    const { s } = await cliente(req), compras = await comprasDe(s.uid);
    return { compras, porConfirmar: porConfirmar(compras).map(x => x.id) };
  });
  ruta('POST', '/compras/:id/:accion', async ({ req, p }) => {
    const { s, c } = await cliente(req);
    if (!['recibido', 'no-llego'].includes(p.accion)) falla(404, 'Acción desconocida');
    const m = /^([wr])_(\d{13}[a-z0-9]{6})$/.exec(p.id); if (!m) falla(404, 'No encontramos esta compra');
    const col = m[1] === 'w' ? 'consultasRed' : 'pedidosRed', d = await bd.leer(`${col}/${m[2]}`);
    if (!d || (m[1] === 'w' ? d.comprador : d.clienteUid) !== s.uid) falla(404, 'No encontramos esta compra');
    const est = m[1] === 'w' ? await estadoConsulta(m[2], d) : (d.estado === 'enviado' ? await estadoPedidoRW(m[2], d) : 'anterior');
    if (FINALES.includes(est)) return { estado: est };
    if (p.accion === 'recibido' && m[1] === 'w' && d.servicio && !['confirmado', 'terminado'].includes(est)) falla(409, 'Podés confirmar el trabajo cuando tu prestador confirme la contratación');
    memo.borrar('pc:' + s.uid);
    const vendPerfil = m[1] === 'w' ? ((await pubPorId(d.publicacion)) || {}).autorId : d.vendedorPerfil;
    if (p.accion === 'recibido') {
      await bd.guardar(`${col}/${m[2]}`, m[1] === 'w' ? { estado: 'entregado', entregadoEn: Date.now() } : { entregadoEn: Date.now(), entregaMarcadaPor: 'cliente' });
      if (vendPerfil) await Promise.all([sumarAfinidad(s.uid, vendPerfil, 4), avisar(d.vendedorUid, c.perfilId, 'compra_recibida', { compra: p.id, ...(d.servicio ? { servicio: true } : {}) })]);
      await primeraVenta(d.vendedorUid, c.perfilId, s.uid).catch(e => console.warn('plan, primera venta:', e && e.message));
      if (m[1] === 'w' && d.servicio && d.publicacion) { await bd.sumar('publicaciones/' + d.publicacion, { interacciones: 5 * Math.max(1, num(d.peso)) }); memo.borrar('recientes'); memo.borrar('datosVendedores'); memo.borrar('pub:' + d.publicacion); }
      borrarEstad(d.vendedorUid);
      return { estado: 'entregado' };
    }
    await bd.guardar(`${col}/${m[2]}`, m[1] === 'w' ? { estado: 'no_llego', noLlego: Date.now() } : { noLlego: Date.now() });
    if (m[1] === 'w' ? d.entrega === 'domicilio' : d.paso && d.entrega !== 'retiro') await noLlegoAlDelivery(m[1] === 'w' ? 'wayshop' : 'rw', m[2]);
    if (vendPerfil) await avisar(d.vendedorUid, c.perfilId, 'compra_no_llego', { compra: p.id, ...(d.servicio ? { servicio: true } : {}) });
    borrarEstad(d.vendedorUid);
    return { estado: 'no_llego' };
  });
  ruta('POST', '/pedidos-vistos', async ({ req }) => {
    const s = await sesion(req);
    const l = (await bd.consultar('notificacionesRed', { donde: { uid: s.uid, leida: false }, limite: 200 })).filter(d => ['pedido', 'consulta'].includes(d.datos.accion));
    await Promise.all(l.map(d => bd.guardar('notificacionesRed/' + d.id, { leida: true })));
    return { vistos: l.length };
  });
  ruta('POST', '/compras-vistas', async ({ req }) => {
    const s = await sesion(req), b = await cuerpo(req).catch(() => ({})), id = String((b && b.id) || '');
    const l = (await bd.consultar('notificacionesRed', { donde: { uid: s.uid, globo: true }, limite: 99 })).filter(d => !id || d.id === id);
    await Promise.all(l.map(d => bd.guardar('notificacionesRed/' + d.id, { leida: true, globo: false })));
    return { vistas: l.length };
  });
  ruta('GET', '/panel/estadisticas', async ({ req, q }) => {
    const v = await miembro(req), uid = v.s.uid;
    const dias = [7, 15, 30, 90, 365].includes(num(q.get('dias'))) ? num(q.get('dias')) : 30;
    return memo.usar(`est:${uid}:${dias}`, 5 * MIN, async () => {
      const ahora = Date.now(), desde = ahora - dias * DIA;
      const diaDe = ts => Math.min(dias - 1, Math.max(0, Math.floor((ts - desde) / DIA)));
      const serie = () => new Array(dias).fill(0);
      const mios = await misPerfiles(v);
      const pubs = (await Promise.all(mios.map(id => bd.consultar('publicaciones', { donde: { autorId: id }, limite: 300 })))).flat().map(d => ({ id: d.id, ...d.datos })).filter(x => x.estado !== 'eliminada');
      const nombreProp = new Map(pubs.flatMap(p => (p.propios || []).map(x => [x.pid, x.nombre])));
      const vale = x => !['descartado', 'anulado'].includes(x.estado) && !(x.estado === 'pendiente' && ahora - num(x.creadoEn) > 7 * DIA);
      const todas = (await bd.consultar('consultasRed', { donde: { vendedorUid: uid }, limite: 1000 })).map(d => d.datos).filter(vale).sort((a, b) => a.creadoEn - b.creadoEn);
      const primera = new Map(); for (const x of todas) if (!primera.has(x.comprador)) primera.set(x.comprador, x.creadoEn);
      const enPeriodo = todas.filter(x => x.creadoEn >= desde);
      const porDia = serie(), porProd = new Map(), compradores = new Map(), aprobadasPorDia = serie();
      for (const x of todas) { const t = num(x.aprobadoEn || x.preparandoEn || x.enviadoEn || x.confirmadoEn || x.terminadoEn); if (['aprobado', 'preparando', 'enviado', 'confirmado', 'terminado', 'entregado'].includes(x.estado) && t >= desde) aprobadasPorDia[diaDe(t)]++; }
      const gastos = new Map();
      let unidades = 0, monto = 0;
      for (const x of enPeriodo) {
        porDia[diaDe(x.creadoEn)]++;
        compradores.set(x.comprador, (compradores.get(x.comprador) || 0) + 1);
        { const g = gastos.get(x.comprador) || { perfil: x.compradorPerfil, gastado: 0, pedidos: 0 }; g.pedidos++; g.gastado += (x.items || []).reduce((n, it) => n + Math.max(1, num(it.cantidad)) * num(it.precio), 0); gastos.set(x.comprador, g); }
        for (const it of x.items || []) { const n = Math.max(1, num(it.cantidad)); unidades += n; monto += n * num(it.precio); const k = nombreProp.get(it.pid) || 'Producto'; porProd.set(k, (porProd.get(k) || 0) + n); }
      }
      const ventas = { compras: enPeriodo.length, unidades, monto, compradores: compradores.size,
        nuevos: [...compradores.keys()].filter(c => primera.get(c) >= desde).length, recurrentes: [...compradores.values()].filter(n => n > 1).length,
        porDia, aprobadasPorDia, top: [...porProd.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([nombre, n]) => ({ nombre, unidades: n })), clientesTop: [] };
      const mejores = [...gastos.values()].sort((a, b) => b.gastado - a.gastado).slice(0, 5);
      await precargar([], mejores.map(g => g.perfil).filter(Boolean));
      for (const g of mejores) { const pf = g.perfil ? await perfilPorId(g.perfil) : null; ventas.clientesTop.push({ nombre: pf ? `${primerNombre(pf.nombre)} ${pf.apellido ? String(pf.apellido).trim().charAt(0).toUpperCase() + '.' : ''}`.trim() || 'Cliente' : 'Cliente', gastado: g.gastado, pedidos: g.pedidos }); }
      const avisos = (await bd.consultar('notificacionesRed', { donde: { uid }, limite: 1000 })).map(d => d.datos).filter(x => num(x.creadoEn) >= desde);
      const GRUPOS = { meGusta: a => a.startsWith('megusta'), comentarios: a => ['comentario', 'respuesta', 'comentario_perfil'].includes(a), compartidos: a => a.startsWith('compartio'), seguidores: a => a === 'seguir', teBuscan: a => a === 'consulta_match' };
      const interacciones = {}; for (const k of Object.keys(GRUPOS)) interacciones[k] = { total: 0, porDia: serie() };
      for (const x of avisos) for (const [k, f] of Object.entries(GRUPOS)) if (f(String(x.accion || ''))) { interacciones[k].total++; interacciones[k].porDia[diaDe(x.creadoEn)]++; }
      const activas = pubs.filter(x => x.estado === 'activa');
      const fotoDe = p => { const x = (p.propios || [])[0] || (p.productos || [])[0]; return x ? x.imagen || (x.fotos || [])[0] || '' : (p.fotos || [])[0] || ''; };
      const topPubs = activas.map(p => ({ id: p.id, titulo: limpio(p.titulo || (p.combo && p.combo.nombre) || p.texto || 'Publicación', 80), foto: fotoDe(p), meGusta: Math.max(0, num(p.meGusta)), comentarios: Math.max(0, num(p.comentarios)), vistas: Math.max(0, num(p.interacciones)) }))
        .sort((a, b) => (b.meGusta + 2 * b.comentarios + b.vistas) - (a.meGusta + 2 * a.comentarios + a.vistas)).slice(0, 5);
      const guardados = (await Promise.all(activas.slice(0, 20).map(p => bd.consultar('guardadosRed', { donde: { publicacion: p.id }, limite: 500 })))).reduce((n, l) => n + l.length, 0);
      const u = await usuarioRW(uid);
      let revende = { disponible: false };
      if (esVendedor(u) && (await tiendasDe(uid, u)).some(x => x.activa)) {
        const peds = await verPedidos(await bd.consultar('pedidosRed', { donde: { vendedorUid: uid }, limite: 300 }).then(l => l.filter(d => d.datos.estado === 'enviado' && num(d.datos.creadoEn) >= desde)), 'vendedor');
        const estados = { pendiente: 0, aprobado: 0, entregado: 0, cancelado: 0 }; let montoW = 0; const aprobadosPorDia = serie();
        for (const p of peds) { estados[p.situacion] = (estados[p.situacion] || 0) + 1; if (['aprobado', 'entregado'].includes(p.situacion)) { montoW += num(p.total); aprobadosPorDia[diaDe(num(p.creadoEn))]++; } }
        const vr = ventasTiendaRW((await bd.consultar(`usuarios/${uid}/pedidos`, { limite: 500 })).map(d => d.datos), desde);
        revende = { disponible: true, wayshop: { pedidos: peds.length, ...estados, monto: montoW, aprobadosPorDia }, porAprobar: vr.porAprobar,
          clientes: vr.clientes, tienda: { pedidos: vr.pagados, productos: vr.unidades, facturacion: vr.facturacion, ticket: vr.ticket, masVendidos: vr.masVendidos } };
      }
      return { dias, desde, ventas, interacciones, topPubs, guardados, revende };
    });
  });
  return { atender, vistaPrevia, recordarTurnos, recordarPlanes };
}

function bdMemoria(inicial = {}, alCambiar = datos => datos) {
  const d = new Map(Object.entries(inicial));
  const copia = v => (v === undefined ? null : structuredClone(v));
  const listo = () => alCambiar(Object.fromEntries(d));
  return {
    async leer(r) { return copia(d.get(r)); },
    async leerVarios(l) { return l.map(r => copia(d.get(r))); },
    async guardar(r, v) { d.set(r, { ...(d.get(r) || {}), ...copia(v) }); listo(); },
    async crear(r, v) { if (d.has(r)) return false; d.set(r, copia(v)); listo(); return true; },
    async borrar(r) { d.delete(r); listo(); },
    async sumar(r, v) { const x = { ...(d.get(r) || {}) }; for (const k in v) x[k] = num(x[k]) + v[k]; d.set(r, x); listo(); return Object.fromEntries(Object.keys(v).map(k => [k, x[k]])); },
    async consultar(col, { donde = {}, limite = 100 } = {}) {
      const n = col.split('/').length + 1;
      return [...d.entries()].filter(([k, v]) => k.startsWith(col + '/') && k.split('/').length === n && Object.entries(donde).every(([c, x]) => v[c] === x))
        .sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(0, limite).map(([k, v]) => ({ id: k.split('/').pop(), datos: copia(v) }));
    },
  };
}

const b64u = s => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deB64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0));

function aValor(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(aValor) } };
  return { mapValue: { fields: aCampos(v) } };
}
const aCampos = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => [k, aValor(v)]));
function deValor(v) {
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return Date.parse(v.timestampValue);
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(deValor);
  if ('mapValue' in v) return deCampos(v.mapValue.fields);
  return null;
}
const deCampos = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, deValor(v)]));

function bdFirestore(env) {
  let token = null;
  async function pedirToken() {
    const cs = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_KEY), ahora = Math.floor(Date.now() / 1000);
    const cuerpo = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64u(JSON.stringify({ iss: cs.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat: ahora, exp: ahora + 3600 }));
    const pem = cs.private_key.replace(/\\n/g, '\n').replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
    const k = await crypto.subtle.importKey('pkcs8', Uint8Array.from(atob(pem), c => c.charCodeAt(0)), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
    const firma = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', k, new TextEncoder().encode(cuerpo)));
    const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: cuerpo + '.' + b64u(String.fromCharCode(...firma)) }) });
    if (!r.ok) throw new Error('No se pudo autenticar con Firestore: ' + r.status);
    const d = await r.json();
    token = { valor: d.access_token, vence: Date.now() + (d.expires_in - 120) * 1000 };
    return token.valor;
  }
  const autorizacion = async () => (token && token.vence > Date.now() ? token.valor : pedirToken());
  const raiz = `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`, api = 'https://firestore.googleapis.com/v1/';
  const ruta = r => r.split('/').map(encodeURIComponent).join('/');
  async function llamar(url, metodo = 'GET', body) {
    const r = await fetch(api + url, { method: metodo, headers: { Authorization: 'Bearer ' + await autorizacion(), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    if (r.ok) return r.json();
    throw Object.assign(new Error(`Firestore ${r.status}: ${(await r.text()).slice(0, 300)}`), { status: r.status });
  }
  return {
    preparar: autorizacion,
    async leerVarios(l) {
      const r = [];
      for (let i = 0; i < l.length; i += 100) {
        const tanda = l.slice(i, i + 100), m = new Map();
        for (const x of await llamar(`${raiz}:batchGet`, 'POST', { documents: [...new Set(tanda)].map(d => `${raiz}/${d}`) })) if (x.found) m.set(x.found.name, deCampos(x.found.fields));
        r.push(...tanda.map(d => m.get(`${raiz}/${d}`) || null));
      }
      return r;
    },
    async leer(r) { try { return deCampos((await llamar(`${raiz}/${ruta(r)}`)).fields); } catch (e) { if (e.status === 404) return null; throw e; } },
    async guardar(r, v) {
      const campos = aCampos(v), m = Object.keys(campos).map(k => 'updateMask.fieldPaths=' + encodeURIComponent(k)).join('&');
      if (m) await llamar(`${raiz}/${ruta(r)}?${m}`, 'PATCH', { fields: campos });
    },
    async crear(r, v) {
      try { await llamar(`${raiz}/${ruta(r)}?currentDocument.exists=false`, 'PATCH', { fields: aCampos(v) }); return true; } catch (e) { if (e.status === 409 || (e.status === 400 && /ALREADY_EXISTS|FAILED_PRECONDITION/.test(e.message))) return false; throw e; }
    },
    async borrar(r) { await llamar(`${raiz}/${ruta(r)}`, 'DELETE'); },
    async sumar(r, v) {
      const ks = Object.keys(v);
      const x = await llamar(`${raiz}:commit`, 'POST', { writes: [{ transform: { document: `${raiz}/${r}`, fieldTransforms: ks.map(k => ({ fieldPath: k, increment: aValor(v[k]) })) } }] });
      const res = (((x && x.writeResults) || [])[0] || {}).transformResults || [];
      return Object.fromEntries(ks.map((k, i) => [k, res[i] ? Number(deValor(res[i])) : NaN]));
    },
    async consultar(col, { donde = {}, limite = 100, campos = null } = {}) {
      const partes = col.split('/'), ultima = partes.pop(), padre = partes.length ? raiz + '/' + ruta(partes.join('/')) : raiz;
      const f = Object.entries(donde).map(([k, v]) => ({ fieldFilter: { field: { fieldPath: k }, op: 'EQUAL', value: aValor(v) } }));
      const q = { from: [{ collectionId: ultima }], limit: limite };
      if (campos) q.select = { fields: campos.map(fieldPath => ({ fieldPath })) };
      if (f.length) q.where = f.length === 1 ? f[0] : { compositeFilter: { op: 'AND', filters: f } };
      const r = await llamar(`${padre}:runQuery`, 'POST', { structuredQuery: q });
      return r.filter(x => x.document).map(x => ({ id: x.document.name.split('/').pop(), datos: deCampos(x.document.fields) }));
    },
  };
}

function verificadorFirebase(env) {
  let llaves = null, vence = 0;
  async function traer() {
    if (llaves && Date.now() < vence) return llaves;
    const r = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');
    if (!r.ok) throw new Error('No se pudieron leer las claves de Firebase');
    llaves = (await r.json()).keys; vence = Date.now() + 60 * MIN;
    return llaves;
  }
  return async t => {
    try {
      const [h, c, f] = t.split('.'), dec = x => JSON.parse(new TextDecoder().decode(deB64u(x)));
      const cab = dec(h), p = dec(c), pid = env.FIREBASE_PROJECT_ID, ahora = Date.now() / 1000;
      if (cab.alg !== 'RS256' || !pid || p.aud !== pid || p.iss !== 'https://securetoken.google.com/' + pid) return null;
      if (!p.sub || p.exp < ahora || p.iat > ahora + 300) return null;
      const k = (await traer()).find(x => x.kid === cab.kid);
      if (!k) { vence = 0; return null; }
      const pub = await crypto.subtle.importKey('jwk', k, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
      if (!(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', pub, deB64u(f), new TextEncoder().encode(h + '.' + c)))) return null;
      return { uid: p.sub, email: p.email || '', };
    } catch (e) { console.error('sesión:', e && e.message); return null; }
  };
}

function dependencias(env, catalogo) {
  const URLS = {
    precios: env.URL_PRECIOS || 'https://preciosmayoristasrevendedores.tuweb.workers.dev',
    pedidos: env.URL_PEDIDOS || 'https://workerwebcliente.tuweb.workers.dev',
    legales: env.URL_LEGALES || 'https://legales.tuweb.workers.dev',
  };
  const ligas = { precios: env.SERVICIO_PRECIOS, pedidos: env.SERVICIO_PEDIDOS, legales: env.SERVICIO_LEGALES };
  const llamar = (w, camino, init = {}) => {
    const r = new Request(URLS[w] + camino, { ...init, signal: AbortSignal.timeout(12000) });
    return ligas[w] ? ligas[w].fetch(r) : fetch(r);
  };
  const credencial = env.CLAVE_PRECIOS ? { headers: { 'X-Servicio-Key': env.CLAVE_PRECIOS } } : {};
  const delivery = async (camino, datos) => {
    if (!env.CLAVE_DELIVERY) throw Object.assign(new Error('Delivery Ways todavía no está conectado'), { sinConexion: true });
    const r = new Request((env.URL_DELIVERY || 'https://enviosadomicilio.revendeways.shop') + camino, { method: datos === undefined ? 'GET' : 'POST', signal: AbortSignal.timeout(10000),
      headers: { 'Content-Type': 'application/json', 'X-Clave-Delivery': env.CLAVE_DELIVERY }, ...(datos === undefined ? {} : { body: JSON.stringify(datos) }) });
    const res = env.SERVICIO_DELIVERY ? await env.SERVICIO_DELIVERY.fetch(r) : await fetch(r);
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(d.error || 'Delivery Ways respondió ' + res.status), { status: res.status, datos: d });
    return d;
  };
  const mp = async (metodo, camino, datos) => {
    if (!env.MP_ACCESS_TOKEN) throw new Error('Mercado Pago no está configurado');
    const res = await fetch('https://api.mercadopago.com' + camino, { method: metodo, signal: AbortSignal.timeout(12000),
      headers: { Authorization: 'Bearer ' + env.MP_ACCESS_TOKEN, 'Content-Type': 'application/json', ...(metodo === 'POST' ? { 'X-Idempotency-Key': crypto.randomUUID() } : {}) },
      ...(datos === undefined ? {} : { body: JSON.stringify(datos) }) });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error((d && (d.message || d.error)) || 'Mercado Pago respondió ' + res.status), { status: res.status });
    return d;
  };
  const leer = async (w, c) => { const r = await llamar(w, c, credencial); if (!r.ok) throw new Error(`${w}${c} respondió ${r.status}`); return r.json(); };
  return {
    env, bd: bdFirestore(env), verificarToken: verificadorFirebase(env), delivery, mp,
    async catalogoBase() {
      const total = c => Object.values(c || {}).reduce((n, l) => n + (Array.isArray(l) ? l.length : 0), 0);
      const COPIA = 'sistema/catalogo-base.json';
      let previo;
      const copia = async () => { if (previo === undefined) { try { const o = env.FOTOS && await env.FOTOS.get(COPIA); previo = o ? await o.json() : null; } catch (_) { previo = null; } } return previo; };
      try {
        const opciones = { signal: AbortSignal.timeout(15000), cf: { cacheTtl: 600 } };
        const r = await fetch(env.URL_TIENDA || 'https://revendeways.shop/tienda.html', opciones);
        if (!r.ok) throw new Error('tienda.html respondió ' + r.status);
        const nuevo = importarCatalogo(await r.text()).catalogo;
        const esperado = Math.max(total(await copia()), total(catalogo));
        if (!total(nuevo) || total(nuevo) < esperado * 0.6) throw new Error(`tienda.html trajo ${total(nuevo)} productos (se esperaban unos ${esperado})`);
        if (env.FOTOS && JSON.stringify(nuevo) !== JSON.stringify(await copia())) await env.FOTOS.put(COPIA, JSON.stringify(nuevo), { httpMetadata: { contentType: 'application/json' } });
        return nuevo;
      } catch (e) { console.warn('catálogo base:', e && e.message); }
      const c = await copia();
      return total(c) ? c : (catalogo || {});
    },
    async catalogoVivo() {
      const [c, precios, o, n] = await Promise.all([leer('precios', '/api/catalogo?categoria=todas'), leer('precios', '/api/products'), leer('precios', '/api/categorias-ocultas').catch(() => ({})), leer('precios', '/api/categorias/listar').catch(() => ({}))]);
      if (!Array.isArray(precios)) throw new Error('la lista de precios no llegó');
      const extras = (n.categorias || []).filter(x => x && x.id && x.nombre);
      return { catalogos: c.catalogos || {}, agregados: c.agregados || {}, precios, ocultas: o.categorias || [], extras: extras.map(x => x.id),
        nombres: { ...(n.nombresFijos || {}), ...Object.fromEntries(extras.map(x => [x.id, String(x.nombre)])) } };
    },
    async registrarPedido(payload, req) {
      const r = await llamar('pedidos', '/pedido', { method: 'POST', body: JSON.stringify(payload), headers: { 'Content-Type': 'application/json', 'X-RedSocial-Key': env.CLAVE_RED_SOCIAL || '', 'X-Cliente-IP': req.headers.get('CF-Connecting-IP') || '' } });
      const d = await r.json().catch(() => null);
      if (!d) throw new Error('respuesta ilegible ' + r.status);
      return r.ok && d.ok && d.pedidoId ? d : { ok: false, error: d.error };
    },
    async crearEnlaceTienda(datos, token) {
      const r = await llamar('pedidos', '/slug', { method: 'POST', body: JSON.stringify(datos), headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token } });
      const d = await r.json().catch(() => null);
      if (!r.ok || !d || !d.ok) throw new Error('workerwebcliente /slug respondió ' + r.status);
      return String(d.slugId || datos.slugId);
    },
    async registrarLegales(x, req) {
      const r = await llamar('legales', '/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ aceptacionId: crypto.randomUUID(), uid: x.uid, tipo: 'cliente', pedidoId: x.pedidoId || '', nombre: x.nombre, apellido: x.apellido, telefono: x.telefono,
        codigoVendedor: x.codigoVendedor, aceptado: true, aceptoTerminos: true, terminosCondicionesAceptado: true, politicaPrivacidadAceptado: true, versionDocumento: x.version || '1', fecha: x.fecha || '', hora: x.hora || '', timestamp: new Date().toISOString(),
        userAgent: req.headers.get('User-Agent') || '', checkbox: true, origen: 'redsocial' }) });
      if (!r.ok) throw new Error('legales respondió ' + r.status);
    },
    async buscarDireccion(direccion, ciudad, provincia) {
      const q = new URLSearchParams({ direccion, provincia, localidad: ciudad, max: '1', campos: 'ubicacion.lat,ubicacion.lon' });
      const r = await fetch('https://apis.datos.gob.ar/georef/api/v2.0/direcciones?' + q, { signal: AbortSignal.timeout(6000) });
      if (!r.ok) throw new Error('Georef respondió ' + r.status);
      const x = ((await r.json()).direcciones || [])[0];
      return x && x.ubicacion && !vacio(x.ubicacion.lat) ? { lat: x.ubicacion.lat, lon: x.ubicacion.lon } : null;
    },
    async buscarLocalidades(provincia, nombre) {
      const q = new URLSearchParams({ nombre, max: '20', campos: 'nombre,provincia.nombre,centroide.lat,centroide.lon' });
      if (provincia) q.set('provincia', provincia);
      const r = await fetch('https://apis.datos.gob.ar/georef/api/v2.0/localidades?' + q, { signal: AbortSignal.timeout(6000) });
      if (!r.ok) throw new Error('Georef respondió ' + r.status);
      const titulo = s => String(s).toLowerCase().replace(/(^|[\s(.-])\p{L}/gu, x => x.toUpperCase()).replace(/\b(De|Del|La|Las|Los|El|Y)\b(?!$)/g, (x, _g, i) => (i ? x.toLowerCase() : x));
      return ((await r.json()).localidades || []).map(l => ({ nombre: titulo(l.nombre), provincia: l.provincia.nombre, lat: l.centroide && l.centroide.lat, lon: l.centroide && l.centroide.lon }));
    },
    fotos: env.FOTOS ? {
      async guardar(n, bytes, tipo) { await env.FOTOS.put('redsocial/' + n, bytes, { httpMetadata: { contentType: tipo } }); return '/fotos/' + n; },
      async leer(n) { const o = await env.FOTOS.get('redsocial/' + n); return o ? { cuerpo: o.body, tipo: o.httpMetadata.contentType } : null; },
    } : null,
  };
}

let app = null;
const attr = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function etiquetasVista(v) {
  const t = v ? `${v.titulo} | Wayshop` : 'Wayshop, la red social de emprendedores';
  const d = v ? v.descripcion : 'Vendedores de tu ciudad.';
  return `<title>${attr(t)}</title><meta name="description" content="${attr(d)}"><meta property="og:site_name" content="Wayshop"><meta property="og:type" content="website"><meta property="og:title" content="${attr(t)}"><meta property="og:description" content="${attr(d)}">`
    + (v && v.url ? `<meta property="og:url" content="${attr(v.url)}"><link rel="canonical" href="${attr(v.url)}">` : '')
    + '<meta property="og:locale" content="es_AR">'
    + (v && v.imagen ? `<meta property="og:image" content="${attr(v.imagen)}"><meta property="og:image:secure_url" content="${attr(v.imagen)}">${/\.jpe?g($|\?)/i.test(v.imagen) ? '<meta property="og:image:type" content="image/jpeg">' : ''}${v.tarjeta ? '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">' : ''}<meta property="og:image:alt" content="${attr(v.titulo)}"><meta name="twitter:card" content="summary_large_image">` : '<meta name="twitter:card" content="summary">');
}
const LECTOR_VISTA = /facebookexternalhit|facebot|whatsapp|telegrambot|twitterbot|slackbot|discordbot|linkedinbot|skypeuripreview|pinterest|vkshare|redditbot|embedly|applebot|googlebot|bingbot|ia_archiver/i;
const vistaGenerica = url => ({ titulo: 'Wayshop', descripcion: 'La red social de emprendedores: comprá directo a vendedores de tu ciudad.', imagen: url.origin + '/wayshop-vista.jpg', tarjeta: true, url: url.origin + url.pathname });
async function paginaCompartida(req, env, ctx, catalogo, url) {
  let v = null;
  try {
    let cuentaOk = false; try { cuentaOk = !!JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_KEY).private_key; } catch (_) {}
    if (cuentaOk && env.FIREBASE_PROJECT_ID && !env.FIREBASE_PROJECT_ID.startsWith('COPIAR')) {
      app = app || crearApp(dependencias(env, catalogo));
      v = await Promise.race([app.vistaPrevia(url.pathname, url.origin), new Promise(ok => setTimeout(() => ok(null), 2000))]);
    }
  } catch (e) { console.warn('vista previa:', e && e.message); }
  if (!v) v = vistaGenerica(url);
  else if (!v.imagen) v = { ...v, imagen: url.origin + '/wayshop-vista.jpg', tarjeta: true };
  if (LECTOR_VISTA.test(req.headers.get('User-Agent') || '')) {
    const html = `<!doctype html><html lang="es"><head><meta charset="utf-8">${etiquetasVista(v)}</head><body><a href="${attr(v.url)}">${attr(v.titulo)}</a></body></html>`;
    return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300' } });
  }
  const res = await env.ASSETS.fetch(new Request(new URL('/redsocial', url), { headers: req.headers }));
  if (!res.ok) return res;
  const html = (await res.text()).replace(/<title>[^<]*<\/title>/, etiquetasVista(v)).replace('src="config.js"', 'src="/config.js"').replace(/src="wayshop\.png"/g, 'src="/wayshop.png"');
  const h = new Headers(res.headers); h.set('Content-Type', 'text/html; charset=utf-8'); h.set('Cache-Control', 'public, max-age=120'); h.delete('Content-Length'); h.delete('ETag');
  return new Response(html, { status: 200, headers: h });
}
export default {
  async fetch(req, env, ctx, catalogo) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/fotos/') && env.FOTOS) {
      const o = await env.FOTOS.get('redsocial/' + decodeURIComponent(url.pathname.slice(7)));
      if (!o) return new Response('No encontrada', { status: 404 });
      return new Response(o.body, { headers: { 'Content-Type': o.httpMetadata.contentType, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'" } });
    }
    if (req.method === 'GET' && /^\/(p|t|c|u)\/[\w/-]+$/.test(url.pathname) && env.ASSETS) return paginaCompartida(req, env, ctx, catalogo, url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS ? env.ASSETS.fetch(req) : Response.json({ ok: true, servicio: 'red-social', ayuda: 'API en /api/*' });
    let cuentaOk = false; try { cuentaOk = !!JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_KEY).private_key; } catch (_) {}
    if (url.pathname === '/api/salud') {
      const firebase = cuentaOk && !!env.FIREBASE_PROJECT_ID && !env.FIREBASE_PROJECT_ID.startsWith('COPIAR');
      let productos = 0; try { productos = Object.values(await dependencias(env, catalogo).catalogoBase()).reduce((n, l) => n + l.length, 0); } catch (_) {}
      return Response.json({ ok: firebase && !!env.FOTOS && !!env.CLAVE_RED_SOCIAL && productos > 0, servicio: 'red-social', configuracion: { firebase, fotos: !!env.FOTOS, claveRedSocial: !!env.CLAVE_RED_SOCIAL, claveModeracion: !!env.PANEL_ADMIN_KEY, avisosCelular: !!(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY), delivery: !!env.CLAVE_DELIVERY, pagos: !!(env.MP_ACCESS_TOKEN && env.MP_WEBHOOK_SECRET), clavePrecios: !!env.CLAVE_PRECIOS, productosEnCatalogo: productos, paginas: !!env.ASSETS } }, { headers: { 'Cache-Control': 'no-store' } });
    }
    if (!cuentaOk || !env.FIREBASE_PROJECT_ID || env.FIREBASE_PROJECT_ID.startsWith('COPIAR')) return Response.json({ ok: false, error: 'Falta configurar la conexión con Firebase' }, { status: 503 });
    app = app || crearApp(dependencias(env, catalogo));
    return app.atender(req, p => ctx.waitUntil(p));
  },
  async scheduled(evento, env, ctx, catalogo) {
    let cuentaOk = false; try { cuentaOk = !!JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_KEY).private_key; } catch (_) {}
    if (!cuentaOk || !env.FIREBASE_PROJECT_ID || env.FIREBASE_PROJECT_ID.startsWith('COPIAR')) return;
    app = app || crearApp(dependencias(env, catalogo));
    ctx.waitUntil(app.recordarTurnos().catch(e => console.warn('recordatorios:', e && e.message)));
    ctx.waitUntil(app.recordarPlanes().catch(e => console.warn('plan:', e && e.message)));
  },
  _interno: { crearApp, bdMemoria, bdFirestore, dependencias, etiquetasVista, paginaCompartida, whatsappAR, precioVenta, opcionesDe, tokens, parecidas, categoriaDePalabra, configEnlaceRW, enlaceActualizarCombo },
};
