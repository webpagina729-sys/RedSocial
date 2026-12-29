import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/redsocial_worker.js';
import { base, dependenciasDemo, catalogo } from '../src/demo_datos.js';
const { crearApp, bdMemoria, whatsappAR, parecidas, categoriaDePalabra } = worker._interno;

function armar(cambios = {}, dep = {}) {
  const bd = bdMemoria(structuredClone({ ...base, 'clientesRed/lector': { nombre: 'Leo', apellido: 'Lector', perfilId: 'clector00001' }, ...cambios }));
  const deps = { ...dependenciasDemo(bd, { PANEL_ADMIN_KEY: 'clave-admin' }), ...dep };
  const app = crearApp(deps), fondo = [];
  const api = async (metodo, ruta, { uid, body, admin, origen } = {}) => {
    const headers = { 'Content-Type': 'application/json' };
    if (uid === undefined && metodo === 'GET' && !/^\/(inicio|admin|salud)/.test(ruta)) uid = 'lector';
    if (uid) headers.Authorization = 'Bearer demo:' + uid;
    if (admin) headers['X-Panel-Admin-Key'] = admin;
    if (origen) headers.Origin = origen;
    const r = await app.atender(new Request('https://red.prueba/api' + ruta, { method: metodo, headers, body: body ? JSON.stringify(body) : undefined }), p => fondo.push(p));
    await Promise.all(fondo.splice(0));
    const texto = await r.text();
    return { s: r.status, h: r.headers, texto, ...(texto ? JSON.parse(texto) : {}) };
  };
  return { bd, api, deps, app };
}
const alta = { nombre: 'Ana', apellido: 'Gómez', whatsapp: '0291 15 499-1124', direccion: 'Calle 1 100', direccionAlternativa: 'Portón gris', provincia: 'Buenos Aires', ciudad: 'bahia blanca', codigoPostal: '8000', aceptoTerminos: true, aceptoPrivacidad: true, mayorDeEdad: true };
const conCliente = async (x, uid = 'cli_ana') => { const r = await x.api('POST', '/cuenta', { uid, body: alta }); assert.equal(r.s, 200, r.error); return r; };
let n = 0;
const compra = (mas = {}) => ({ clave: 'clave-de-prueba-' + (++n), aceptoTerminos: true, aceptoPrivacidad: true, entrega: 'domicilio', vendedor: 'vdemolucia01', tienda: 'calzados', cat: 'calzados', id: 1, cantidad: 1, seleccion: { talle: '40' }, ...mas });
const PUB_COMBO = Object.keys(base).find(k => k.startsWith('publicaciones/') && base[k].tipo === 'combo').split('/')[1];
const aprobar = async (x, ped) => { const d = await x.bd.leer('pedidosRed/' + ped); await x.bd.guardar(`usuarios/${d.vendedorUid}/pedidos/${d.pedidoId}`, { estado: 'entregado' }); };

test('WhatsApp argentino', () => {
  for (const v of ['0291 15 499-1124', '+54 9 291 4991124', '2914991124', '5492914991124']) assert.equal(whatsappAR(v), '5492914991124', v);
  assert.equal(whatsappAR('11 15 2345 6789'), '5491123456789');
  assert.equal(whatsappAR('123'), '');
});
test('detector: sinónimos y errores de tipeo', () => {
  assert.equal(categoriaDePalabra('zapas'), 'calzados');
  assert.equal(categoriaDePalabra('perfune'), 'perfumes');
  assert.equal(categoriaDePalabra('zapatiya'), 'calzados');
  assert.equal(categoriaDePalabra('mesa'), null);
  assert.ok(parecidas('zapatilla', 'zapatillas') > 0.7);
});
test('inicio público: no filtra datos privados', async () => {
  const x = armar(), r = await x.api('GET', '/inicio');
  assert.equal(r.s, 200); assert.equal(r.publicaciones.length, 6);
  assert.equal(r.publicaciones[0].tipo, 'combo');
  const todo = [r.texto, ...(await Promise.all(['/vendedores', '/sociedades', '/perfil/vdemolucia01', '/perfil/vdemolucia01/opiniones', '/perfil/vdemolucia01/publicaciones', '/perfil/vdemolucia01/tienda/calzados'].map(u => x.api('GET', u)))).map(z => { assert.equal(z.s, 200); return z.texto; })].join();
  for (const m of ['RW-DEMO', 'ven_lucia', 'cli_sofia', '291000', 'ejemplo.com', 'inversion', 'ganancia', 'dato privado', 'porcentaje', '"lat"']) assert.ok(!todo.includes(m), 'filtra ' + m);
});
test('precio: mismo cálculo que tienda.html (margen, promoción, manual, variante)', async () => {
  let x = armar();
  let r = await x.api('GET', '/producto?vendedor=vdemolucia01&tienda=calzados&cat=calzados&id=1');
  assert.equal(r.producto.precio, Math.round(37000 * 1.30));
  r = await x.api('GET', '/producto?vendedor=vdemolucia01&tienda=perfumes&cat=perfumes&id=2');
  assert.equal(r.producto.antes, 6800); assert.equal(r.producto.precio, 5780); assert.equal(r.producto.pct, 15);
  x = armar({ 'usuarios/ven_lucia': { ...base['usuarios/ven_lucia'], preciosManualCat: { perfumes: { 2: 9999 } } }, 'configuracionGlobal/preciosVariantesGlobal': { calzados: { 1: { 43: 40000 } } } });
  assert.equal((await x.api('GET', '/producto?vendedor=vdemolucia01&tienda=perfumes&cat=perfumes&id=2')).producto.precio, 9999);
  r = await x.api('GET', '/producto?vendedor=vdemolucia01&tienda=calzados&cat=calzados&id=1');
  assert.equal(r.producto.preciosOpcion['43'].precio, 52000);
});
test('sin stock: global, del vendedor o eliminado, la publicación se sigue viendo', async () => {
  const ver = async x => (await x.api('GET', '/publicacion/' + PUB_COMBO));
  const casos = [armar({ 'configuracionGlobal/stockGlobal': { calzados: { 2: false } } }),
    armar({ 'usuarios/ven_lucia': { ...base['usuarios/ven_lucia'], stockProductosCat: { calzados: { 2: false } } } }),
    armar({}, { catalogoVivo: async () => ({ catalogos: { calzados: [1] }, agregados: {}, precios: [], ocultas: [] }) }),
    armar({}, { catalogoBase: async () => ({ ...catalogo, calzados: catalogo.calzados.slice(0, 1) }) })];
  for (const x of casos) {
    const r = await ver(x);
    assert.equal(r.s, 200); assert.deepEqual(r.publicacion.productos.map(p => p.estado), ['ok', 'sin_stock']);
    assert.equal(r.publicacion.combo.estado, 'sin_stock'); assert.ok(r.publicacion.productos[1].imagen);
    assert.equal((await x.api('GET', '/combo/' + PUB_COMBO)).s, 409);
  }
});
test('combo apagado o tienda sin márgenes: se ve, pero no se compra', async () => {
  const x = armar({ 'usuarios/ven_lucia/combos/combo_demo1': { ...base['usuarios/ven_lucia/combos/combo_demo1'], activo: false } });
  assert.equal((await x.api('GET', '/publicacion/' + PUB_COMBO)).publicacion.combo.estado, 'en_actualizacion');
  const r = await x.api('GET', '/perfil/vdemovaleria/tienda/perfumes');
  assert.equal(r.s, 409); assert.match(r.error, /tienda de la vendedora está en actualización/);
});
test('sociedades: integrantes, tienda propia y aviso', async () => {
  const r = await armar().api('GET', '/sociedades');
  assert.equal(r.sociedades.length, 2);
  const v = r.sociedades[1].integrantes.find(i => i.nombre === 'Valeria');
  assert.equal(v.tienda, null);
  assert.equal(v.aviso, 'La tienda de la vendedora está en actualización. Volvé más tarde o podés visitar la tienda de otro miembro de la sociedad.');
  assert.equal(r.sociedades[0].integrantes[1].tienda, 'calzados');
});
test('registro: valida, guarda y arma la ficha pública', async () => {
  const x = armar();
  assert.equal((await x.api('POST', '/cuenta', { body: alta })).s, 401);
  assert.equal((await x.api('POST', '/cuenta', { uid: 'a', body: { ...alta, whatsapp: '12' } })).campo, 'whatsapp');
  assert.equal((await x.api('POST', '/cuenta', { uid: 'a', body: { ...alta, aceptoTerminos: false } })).s, 400);
  assert.equal((await x.api('POST', '/cuenta', { uid: 'a', body: { ...alta, mayorDeEdad: undefined } })).s, 400);
  const r = await x.api('POST', '/cuenta', { uid: 'a', body: { ...alta, direccion: '', codigoPostal: '' } });
  assert.equal(r.cuenta.ciudad, 'Bahía Blanca'); assert.deepEqual(r.faltan.map(f => f.campo), ['direccion', 'codigoPostal']);
  const f = await x.api('GET', '/perfil/' + r.cuenta.perfilId);
  assert.equal(f.perfil.apellido, 'Gómez'); assert.equal(f.perfil.rol, 'cliente'); assert.ok(!f.texto.includes('4991124')); assert.ok(!f.texto.includes('Calle'));
  assert.equal((await x.api('POST', '/cuenta', { uid: 'a', body: { ...alta, nombre: 'Otra' } })).cuenta.nombre, 'Ana');
});
test('compra: pedido igual al de tienda.html y WhatsApp con el mismo mensaje', async () => {
  let enviado; const x = armar(); const real = x.deps.registrarPedido;
  x.deps.registrarPedido = async (p, q) => { enviado = p; return real(p, q); };
  await conCliente(x);
  const r = await x.api('POST', '/comprar', { uid: 'cli_ana', body: compra({ cantidad: 2 }) });
  assert.equal(r.s, 200, r.error); assert.equal(r.total, 48100 * 2 + 12000);
  assert.equal(enviado.codigoVendedor, 'RW-DEMO1'); assert.equal(enviado.telefono, '2914991124'); assert.equal(enviado.items[0].talle, '40');
  assert.equal(enviado.productos[0], 'Zapatilla urbana Celeste Nube (T.40)'); assert.equal(enviado.nicho, 'calzados'); assert.equal(enviado.tipoEntrega, 'domicilio');
  assert.equal(r.whatsapp, 'https://wa.me/5492910000001?text=' + encodeURIComponent('Hola Lucía acabo de confirmar un pedido en tu tienda a nombre de Ana Gómez, espero la factura pendiente de pago. Muchas gracias ♥'));
});
test('compra: combo reparte el precio exacto y exige las opciones', async () => {
  let enviado; const x = armar(); const real = x.deps.registrarPedido; x.deps.registrarPedido = async (p, q) => { enviado = p; return real(p, q); };
  await conCliente(x);
  const c = compra({ publicacion: PUB_COMBO, combo: { 'calzados:1': { talle: '40' } }, entrega: 'retiro', id: undefined });
  assert.match((await x.api('POST', '/comprar', { uid: 'cli_ana', body: c })).error, /talle/);
  const r = await x.api('POST', '/comprar', { uid: 'cli_ana', body: { ...c, combo: { 'calzados:1': { talle: '40' }, 'calzados:2': { talle: '41' } } } });
  assert.equal(r.s, 200, r.error); assert.equal(r.total, 93000);
  assert.equal(enviado.items.reduce((a, i) => a + i.precio, 0), 92000); assert.ok(enviado.items.every(i => i.comboRealId === 'combo_demo1' && i.cantidad === 1));
});
test('compra: indumentaria manda moldería y color', async () => {
  let enviado; const x = armar(); const real = x.deps.registrarPedido; x.deps.registrarPedido = async (p, q) => { enviado = p; return real(p, q); };
  await conCliente(x);
  const b = compra({ vendedor: 'vdemodiego01', tienda: 'indumentaria', cat: 'indumentaria', id: 68001, seleccion: { molderia: 'hombre', talle: 'XS', color: 'Blanco' }, envio: { ciudad: 'La Plata', provincia: 'Buenos Aires' } });
  assert.match((await x.api('POST', '/comprar', { uid: 'cli_ana', body: b })).error, /talle/);
  const r = await x.api('POST', '/comprar', { uid: 'cli_ana', body: { ...b, seleccion: { molderia: 'mujer', talle: 'XS', color: 'Blanco' } } });
  assert.equal(r.s, 200, r.error); assert.equal(enviado.items[0].molderia, 'mujer'); assert.equal(enviado.items[0].color, 'Blanco');
});
test('compra: errores no abren WhatsApp ni duplican', async () => {
  const x = armar(); await conCliente(x);
  x.deps.registrarPedido = async () => ({ ok: false, error: 'El precio no coincide' });
  let r = await x.api('POST', '/comprar', { uid: 'cli_ana', body: compra() });
  assert.equal(r.s, 409); assert.equal(r.error, 'El precio no coincide'); assert.equal(r.whatsapp, undefined);
  x.deps.registrarPedido = async () => { throw new Error('tiempo agotado'); };
  r = await x.api('POST', '/comprar', { uid: 'cli_ana', body: compra() }); assert.equal(r.s, 502); assert.equal(r.verPedidos, true);
  const y = armar(); await conCliente(y); let veces = 0; const real = y.deps.registrarPedido; y.deps.registrarPedido = async p => { veces++; return real(p); };
  const c = compra(), [a, b] = await Promise.all([y.api('POST', '/comprar', { uid: 'cli_ana', body: c }), y.api('POST', '/comprar', { uid: 'cli_ana', body: c })]);
  const d = await y.api('POST', '/comprar', { uid: 'cli_ana', body: c });
  assert.equal(veces, 1); assert.deepEqual([a.s, b.s].sort(), [200, 409]); assert.equal(d.repetido, true);
  assert.equal((await y.api('POST', '/comprar', { uid: 'cli_ana', body: compra({ totalVisto: 1 }) })).cambioPrecio, true);
  assert.equal((await y.api('POST', '/comprar', { uid: 'cli_ana', body: compra({ cantidad: 1e9 }) })).s, 400);
});
test('calificación: solo con compra aprobada y recibida, una vez', async () => {
  const x = armar(); await conCliente(x);
  const { pedido } = await x.api('POST', '/comprar', { uid: 'cli_ana', body: compra() });
  const cal = (uid = 'cli_ana', estrellas = 5) => x.api('POST', `/pedidos/${pedido}/calificar`, { uid, body: { estrellas, comentario: 'Genial' } });
  assert.equal((await cal()).s, 409);
  assert.equal((await x.api('POST', `/pedidos/${pedido}/entregado`, { uid: 'cli_ana' })).s, 409);
  await aprobar(x, pedido);
  assert.equal((await x.api('GET', '/mis-pedidos', { uid: 'cli_ana' })).pedidos[0].situacion, 'aprobado');
  assert.equal((await cal()).s, 409);
  assert.equal((await x.api('POST', `/pedidos/${pedido}/entregado`, { uid: 'ven_martin' })).s, 404);
  assert.equal((await x.api('POST', `/pedidos/${pedido}/entregado`, { uid: 'ven_lucia' })).situacion, 'entregado');
  assert.equal((await cal('cli_ana', 6)).s, 400);
  await conCliente(x, 'cli_otro'); assert.equal((await cal('cli_otro')).s, 404);
  const dos = await Promise.all([cal(), cal()]); assert.deepEqual(dos.map(d => d.s).sort(), [200, 409]);
  const p = (await x.api('GET', '/perfil/vdemolucia01')).perfil; assert.equal(p.opiniones, 10); assert.equal(p.estrellas, 4.8);
});
test('publicaciones del vendedor: combo, promoción y productos', async () => {
  const x = armar();
  const o = await x.api('GET', '/vendedor/opciones', { uid: 'ven_lucia' });
  assert.equal(o.combos.length, 2); assert.equal(o.tiendas.find(t => t.id === 'perfumes').promocion, 'Semana del perfume');
  const crear = (uid, body) => x.api('POST', '/publicaciones', { uid, body: { como: 'vendedor', texto: 'Hola', ...body } });
  assert.equal((await crear('ven_lucia', { tipo: 'combo', tienda: 'perfumes', comboId: 'combo_demo2' })).publicacion.combo.precio, 21000);
  await new Promise(ok => setTimeout(ok, 3));
  assert.equal((await crear('ven_lucia', { tipo: 'promocion', tienda: 'perfumes', productos: [{ cat: 'perfumes', id: 1 }, { cat: 'perfumes', id: 2 }] })).publicacion.productos.length, 1);
  assert.equal((await crear('ven_valeria', { tipo: 'productos', tienda: 'perfumes', productos: [{ cat: 'perfumes', id: 1 }] })).s, 400);
  assert.equal((await crear('ven_carla', { tipo: 'productos', tienda: 'belleza', productos: [{ cat: 'belleza_maquillaje', id: 50001 }] })).s, 400);
  assert.equal((await crear('cli_x', { tipo: 'productos', tienda: 'perfumes', productos: [] })).s, 403);
  assert.equal((await x.api('GET', '/inicio')).publicaciones[0].tipo, 'promocion');
});
test('publicaciones del cliente: inicio, perfil, pausar y borrar', async () => {
  const x = armar(); const { cuenta } = await conCliente(x);
  const r = await x.api('POST', '/publicaciones', { uid: 'cli_ana', body: { texto: 'Busco zapas <b>talle 40</b>', fotos: ['https://otro.sitio/x.jpg'] } });
  assert.deepEqual(r.publicacion.fotos, []);
  const id = r.publicacion.id;
  assert.equal((await x.api('GET', '/inicio')).publicaciones[0].id, id);
  assert.equal((await x.api('GET', `/perfil/${cuenta.perfilId}/publicaciones`)).publicaciones.length, 1);
  assert.equal((await x.api('DELETE', '/publicaciones/' + id, { uid: 'ven_lucia' })).s, 403);
  await x.api('PATCH', '/publicaciones/' + id, { uid: 'cli_ana', body: { pausada: true } });
  assert.equal((await x.api('GET', `/perfil/${cuenta.perfilId}/publicaciones`)).publicaciones.length, 0);
  assert.equal((await x.api('GET', `/perfil/${cuenta.perfilId}/publicaciones`, { uid: 'cli_ana' })).publicaciones.length, 1);
  await x.api('DELETE', '/publicaciones/' + id, { uid: 'cli_ana' });
  assert.equal((await x.api('GET', '/publicacion/' + id)).s, 404);
  for (let i = 0; i < 9; i++) await x.api('POST', '/publicaciones', { uid: 'cli_ana', body: { texto: 'hola ' + i } });
  assert.equal((await x.api('POST', '/publicaciones', { uid: 'cli_ana', body: { texto: 'una más' } })).s, 429);
});
test('recomendaciones: aprende de lo que busca y prioriza su ciudad', async () => {
  const x = armar(); await conCliente(x);
  assert.equal((await x.api('GET', '/recomendados', { uid: 'cli_ana' })).personalizado, false);
  const b = await x.api('GET', '/buscar?q=perfunes', { uid: 'cli_ana' });
  assert.equal(b.publicaciones[0].tipo, 'promocion');
  const r = await x.api('GET', '/recomendados', { uid: 'cli_ana' });
  assert.equal(r.personalizado, true); assert.ok(r.productos.every(p => p.cat === 'perfumes')); assert.equal(r.productos[0].vendedor.mismaCiudad, true);
  assert.ok(!r.productos.some(p => p.id === 50001));
  await x.api('POST', '/intereses', { uid: 'cli_ana', body: { apagado: true } });
  assert.equal((await x.api('GET', '/recomendados', { uid: 'cli_ana' })).apagado, true);
});
test('cercanía: misma ciudad primero, después por distancia', async () => {
  const x = armar(); await conCliente(x);
  const r = await x.api('GET', '/vendedores', { uid: 'cli_ana' });
  assert.deepEqual(r.vendedores.map(v => v.nombre), ['Lucía', 'Martín', 'Carla', 'Diego']);
  assert.ok(r.vendedores[2].km > 15 && r.vendedores[2].km < 40);
  assert.equal((await x.api('GET', '/inicio?zona=ciudad', { uid: 'cli_ana' })).publicaciones.length, 4);
});
test('denuncias, bloqueo y moderación', async () => {
  const x = armar(); await conCliente(x);
  for (let i = 0; i < 5; i++) await conCliente(x, 'u' + i);
  for (let i = 0; i < 5; i++) assert.equal((await x.api('POST', '/denuncias', { uid: 'u' + i, body: { publicacion: PUB_COMBO, motivo: 'spam' } })).s, 200);
  assert.ok((await x.api('POST', '/denuncias', { uid: 'u0', body: { publicacion: PUB_COMBO } })).repetida);
  assert.ok(!(await x.api('GET', '/inicio')).publicaciones.some(p => p.id === PUB_COMBO));
  assert.equal((await x.api('GET', '/admin/denuncias')).s, 403); assert.equal((await x.api('GET', '/admin/denuncias', { admin: 'clave-admin2' })).s, 403);
  assert.equal((await x.api('GET', '/admin/denuncias', { admin: 'clave-admin' })).denuncias[0].motivos.length, 5);
  await x.api('POST', '/admin/publicaciones/' + PUB_COMBO, { admin: 'clave-admin', body: { accion: 'restaurar' } });
  assert.ok((await x.api('GET', '/inicio')).publicaciones.some(p => p.id === PUB_COMBO));
  await x.api('POST', '/bloqueos', { uid: 'cli_ana', body: { perfil: 'vdemolucia01' } });
  assert.ok(!(await x.api('GET', '/inicio', { uid: 'cli_ana' })).publicaciones.some(p => p.autor.nombre === 'Lucía'));
});
test('eliminar la cuenta borra los datos personales', async () => {
  const x = armar(); const { cuenta } = await conCliente(x);
  await x.api('POST', '/publicaciones', { uid: 'cli_ana', body: { texto: 'chau' } });
  assert.equal((await x.api('DELETE', '/cuenta', { uid: 'cli_ana' })).eliminada, true);
  assert.equal(await x.bd.leer('clientesRed/cli_ana'), null); assert.equal((await x.api('GET', '/perfil/' + cuenta.perfilId)).s, 404);
  assert.equal((await x.api('GET', '/inicio')).publicaciones.length, 6);
});
test('permisos de origen y rutas inexistentes', async () => {
  const x = armar();
  assert.equal((await x.api('GET', '/salud', { origen: 'https://mitienda.revendeways.shop' })).h.get('Access-Control-Allow-Origin'), 'https://mitienda.revendeways.shop');
  assert.equal((await x.api('GET', '/salud', { origen: 'https://otro.com' })).h.get('Access-Control-Allow-Origin'), null);
  assert.equal((await x.api('GET', '/nada')).s, 404); assert.equal((await x.api('POST', '/inicio', { body: {} })).s, 405);
  assert.equal((await x.api('GET', '/perfil/..%2Fusuarios')).s, 404);
});

test('nunca sale el precio mayorista ni el margen', async () => {
  const x = armar(); await conCliente(x); let todo = '';
  for (const r of ['/inicio', '/buscar?q=zapatillas', '/perfil/vdemolucia01', '/perfil/vdemolucia01/tienda/calzados', '/producto?vendedor=vdemolucia01&tienda=calzados&cat=calzados&id=1', '/combo/' + PUB_COMBO, '/recomendados', '/sociedades']) { const d = await x.api('GET', r, { uid: 'cli_ana' }); assert.equal(d.s, 200, r); todo += d.texto; }
  for (const costo of [37000, 41000]) assert.ok(!new RegExp(':' + costo + '[,}]').test(todo), 'aparece el costo ' + costo);
  assert.ok(!/porcentaje|rangos|precioCosto/.test(todo));
});
test('categorías creadas en el panel: nombre propio y filtro; las ocultas no aparecen', async () => {
  const vivo = await dependenciasDemo(null, {}).catalogoVivo();
  const x = armar({}, { catalogoVivo: async () => ({ ...vivo, ocultas: ['libreria'], extras: ['mascotas'], nombres: { mascotas: 'Mascotas y más', bazar: 'Hogar' }, agregados: { mascotas: [{ id: 900001, nombre: 'Correa', precio: 5000, imagen: 'https://x.test/a.png' }] } }) });
  const l = (await x.api('GET', '/categorias')).categorias;
  assert.equal(l.find(c => c.id === 'mascotas').nombre, 'Mascotas y más'); assert.equal(l.find(c => c.id === 'bazar').nombre, 'Hogar'); assert.ok(!l.some(c => c.id === 'libreria'));
});

test('un vendedor también puede registrarse y usar la red como cliente, además de seguir vendiendo desde perfil.html', async () => {
  const x = armar();
  const a = await x.api('POST', '/cuenta', { uid: 'ven_lucia', body: alta });
  assert.equal(a.s, 200, a.error); assert.equal(a.esVendedor, true); assert.ok(a.cuenta);
  const v = await x.api('GET', '/cuenta', { uid: 'ven_lucia' });
  assert.equal(v.esVendedor, true); assert.ok(v.cuenta);
  const b = compra({ vendedor: 'vdemodiego01', tienda: 'indumentaria', cat: 'indumentaria', id: 68001, seleccion: { molderia: 'mujer', talle: 'XS', color: 'Blanco' }, envio: { ciudad: 'La Plata', provincia: 'Buenos Aires' } });
  const PUB_MARTIN = Object.keys(base).find(k => k.startsWith('publicaciones/') && base[k].uid === 'ven_martin').split('/')[1];
  for (const [m, r, body] of [['POST', '/comprar', b], ['POST', '/publicaciones', { texto: 'hola, soy clienta también' }], ['GET', '/mis-pedidos'], ['POST', '/denuncias', { publicacion: PUB_MARTIN }], ['POST', '/bloqueos', { perfil: 'vdemomartin1' }]]) assert.equal((await x.api(m, r, { uid: 'ven_lucia', body })).s, 200, r);
  assert.equal((await x.api('POST', '/comprar', { uid: 'ven_lucia', body: compra() })).s, 400);
  const y = armar({}, { verificarToken: async () => ({ uid: 'otro', email: 'Demo@ejemplo.com' }) });
  assert.equal((await y.api('POST', '/cuenta', { uid: 'otro', body: alta })).s, 200);
  assert.equal((await x.api('POST', '/publicaciones', { uid: 'ven_lucia', body: { como: 'vendedor', tipo: 'productos', tienda: 'calzados', productos: [{ cat: 'calzados', id: 1 }], texto: 'x' } })).s, 200);
});
test('sin sesión se ve el inicio y lo que llega por un enlace compartido; nada más', async () => {
  const x = armar();
  assert.equal((await x.api('GET', '/inicio', { uid: null })).s, 200);
  for (const r of ['/publicacion/' + PUB_COMBO, '/combo/' + PUB_COMBO, '/perfil/vdemolucia01', '/perfil/vdemolucia01/tienda/calzados', '/producto?vendedor=vdemolucia01&tienda=calzados&cat=calzados&id=1'])
    for (const uid of [null, 'sin_registro']) assert.equal((await x.api('GET', r, { uid })).s, 200, r + ' ' + uid);
  const leer = ['/vendedores', '/sociedades', '/buscar?q=zapatilla', '/buscar/productos?q=zapatilla', '/perfil/vdemolucia01/publicaciones', '/perfil/vdemolucia01/opiniones',
    '/inicio?zona=ciudad', '/inicio?zona=cercanos', '/mis-pedidos', '/recomendados', '/cuenta'];
  for (const r of leer) assert.equal((await x.api('GET', r, { uid: null })).s, 401, r);
  for (const r of leer.slice(0, -1)) assert.ok((await x.api('GET', r, { uid: 'sin_registro' })).s >= 401, 'sin registro ' + r);
  for (const [m, r] of [['POST', '/comprar'], ['POST', '/publicaciones'], ['POST', '/fotos'], ['POST', '/denuncias'], ['POST', '/bloqueos'], ['POST', '/intereses'], ['PATCH', '/cuenta'], ['DELETE', '/cuenta'], ['POST', '/pedidos/1234567890123abcdef/entregado'], ['POST', '/pedidos/1234567890123abcdef/calificar'], ['PATCH', '/publicaciones/' + PUB_COMBO], ['DELETE', '/publicaciones/' + PUB_COMBO]]) {
    assert.equal((await x.api(m, r, { uid: null, body: {} })).s, 401, m + ' ' + r);
    if (!/pedidos\/|publicaciones\//.test(r)) assert.ok((await x.api(m, r, { uid: 'sin_registro', body: {} })).s >= 403, 'sin registro ' + r);
  }
});
test('mi ciudad: primero lo que más interesa, y al azar con semilla', async () => {
  const x = armar(); await conCliente(x); await conCliente(x, 'cli_dos');
  const ver = async (mas = '', uid = 'cli_ana') => (await x.api('GET', '/inicio?zona=ciudad' + mas, { uid })).publicaciones;
  const antes = await ver(); assert.equal(antes.length, 4); assert.ok(antes.every(p => p.autor.ciudad === 'Bahía Blanca'));
  const termo = antes.find(p => /mate/.test(p.texto)).id; assert.notEqual(antes[0].id, termo);
  const abrir = uid => x.api('GET', '/producto?vendedor=vdemomartin1&tienda=bazar&cat=bazar_bazar&id=60001&pub=' + termo, { uid });
  await abrir('cli_ana'); await abrir('cli_ana'); assert.equal((await x.bd.leer('publicaciones/' + termo)).interacciones, 1, 'una vez por persona');
  await abrir('cli_dos'); await abrir('ven_martin'); assert.equal((await x.bd.leer('publicaciones/' + termo)).interacciones, 2, 'la propia no cuenta');
  await x.api('GET', '/combo/' + PUB_COMBO, { uid: 'cli_ana' });
  await x.api('GET', '/producto?vendedor=vdemolucia01&tienda=calzados&cat=calzados&id=1&pub=' + termo, { uid: 'cli_ana' });
  const y = armar(Object.fromEntries([termo, PUB_COMBO].map(id => ['publicaciones/' + id, { ...base['publicaciones/' + id], interacciones: id === termo ? 9 : 2 }]))); await conCliente(y);
  assert.deepEqual((await y.api('GET', '/inicio?zona=ciudad', { uid: 'cli_ana' })).publicaciones.slice(0, 2).map(p => p.id), [termo, PUB_COMBO]);
  const s = async n => (await ver('&orden=azar&semilla=' + n)).map(p => p.id).join();
  assert.equal(await s('a1'), await s('a1')); assert.ok(new Set(await Promise.all(['a1', 'b2', 'c3', 'd4', 'e5', 'f6'].map(s))).size > 2);
  assert.ok(!/interacciones/.test((await x.api('GET', '/inicio')).texto));
});
test('vendedor más cercano: por domicilio o por teléfono, sin mostrar coordenadas', async () => {
  const x = armar(); await conCliente(x);
  const ver = async (h, uid = 'cli_ana') => { const r = await x.app.atender(new Request('https://red.prueba/api/inicio?zona=cercanos', { headers: { Authorization: 'Bearer demo:' + uid, ...h } })); return { s: r.status, ...(await r.json()) }; };
  let r = await ver(); assert.ok(r.publicaciones.every(p => p.autor.tipo === 'vendedor'));
  const ciudades = l => [...new Set(l.publicaciones.map(p => p.autor.ciudad))];
  assert.deepEqual(ciudades(r), ['Bahía Blanca', 'Punta Alta', 'La Plata']);
  r = await ver({ 'X-Ubicacion': '-34.92,-57.95' }); assert.equal(ciudades(r)[0], 'La Plata');
  assert.ok(!/"lat"|"lon"|telefonoUbic/.test(JSON.stringify(r)));
  assert.equal((await ver({}, 'lector')).completarCiudad, true); assert.equal((await ver({ 'X-Ubicacion': '-34.92,-57.95' }, 'lector')).s, 200); assert.equal((await ver({ 'X-Ubicacion': '999,1' }, 'lector')).s, 400);
  const p = await x.api('POST', '/vendedor/perfil', { uid: 'ven_diego', body: { ubicacion: { lat: -38.7181234, lon: -62.2661234 } } });
  assert.equal(p.ubicacion, 'telefono'); assert.ok(!p.texto.includes('38.7'));
  assert.deepEqual((await x.bd.leer('perfilesPublicos/vdemodiego01')).telefonoUbic.lat, -38.72);
  assert.equal((await ver()).publicaciones.find(q => q.autor.nombre === 'Diego').autor.km < 10, true);
  await x.api('POST', '/vendedor/perfil', { uid: 'ven_diego', body: { ubicacion: null } }); assert.ok((await ver()).publicaciones.find(q => q.autor.nombre === 'Diego').autor.km > 400);
  const y = armar({ 'usuarios/ven_martin': { ...base['usuarios/ven_martin'], direccion: 'Alem 1250' } });
  await y.api('GET', '/vendedor/opciones', { uid: 'ven_martin' }); const f = await y.bd.leer('perfilesPublicos/vdemomartin1');
  assert.notEqual(f.lat, -38.718); assert.equal(f.ciudad, 'Bahía Blanca'); assert.ok(!JSON.stringify(f).includes('Alem'));
});
test('buscador de sociedades: nombre, integrante, creador y celular', async () => {
  const x = armar(), b = async t => (await x.api('GET', '/sociedades?q=' + encodeURIComponent(t)));
  const n = async t => (await b(t)).sociedades.map(s => s.nombre).sort();
  const todas = await n(''); assert.equal(todas.length, 2);
  assert.deepEqual(await n('pasos'), ['Pasos del Sur']); assert.deepEqual(await n('PASOS DEL SUR'), ['Pasos del Sur']);
  assert.deepEqual(await n('martin sosa'), ['Pasos del Sur']); assert.deepEqual(await n('sosa'), ['Pasos del Sur']); assert.deepEqual(await n('mart'), ['Pasos del Sur']);
  assert.deepEqual(await n('lucia ferreyra'), todas); assert.deepEqual(await n('valerya paz'), ['Aromas Unidos']);
  assert.deepEqual(await n('2910000002'), ['Pasos del Sur']); assert.deepEqual(await n('+54 9 291 000-0002'), ['Pasos del Sur']); assert.deepEqual(await n('0291 15 000-0005'), ['Aromas Unidos']);
  assert.deepEqual(await n('29100000'), todas);
  const corto = await b('2910'); assert.equal(corto.sociedades.length, 0); assert.equal(corto.faltanNumeros, true);
  assert.deepEqual(await n('no existe nadie asi'), []);
  for (const t of ['', '2910000002', 'lucia']) assert.ok(!/291000|"tels"|whatsapp/i.test((await b(t)).texto), 'muestra un teléfono');
  assert.ok((await b('')).sociedades.every(s => s.categoriaNombre));
});
test('buscador de productos: solo lo que un emprendedor tiene publicado o en su tienda', async () => {
  const x = armar(), b = t => x.api('GET', '/buscar?q=' + encodeURIComponent(t));
  let r = await b('zapatilla'); assert.ok(r.productos.length >= 2); assert.ok(r.productos.every(p => p.cat === 'calzados' && p.precio > 37000 && p.vendedor.id));
  assert.deepEqual(new Set(r.productos.map(p => p.vendedor.nombre)), new Set(['Lucía', 'Martín']));
  assert.equal((await b('termo')).productos[0].nombre, 'Termo de acero 1 litro');
  assert.ok(catalogo.suplementos.some(p => /Colágeno/.test(p.nombre))); r = await b('colageno'); assert.deepEqual(r.productos, []);
  const con = m => armar({ 'usuarios/ven_martin': { ...base['usuarios/ven_martin'], configTiendaAll: { suplementos: m } } });
  assert.equal((await con({ rangos: [{ de: 0, hasta: 999999, porcentaje: 30 }] }).api('GET', '/buscar?q=colageno')).productos[0].precio, 19760);
  assert.deepEqual((await con({ rangos: [] }).api('GET', '/buscar?q=colageno')).productos, []);
  assert.ok(!(await b('paleta')).productos.some(p => p.id === 50001));
  const viejo = armar({ 'indicesRed/tiendas': { hechoEn: Date.now(), tiendas: JSON.stringify([['ven_valeria', '', ['perfumes']], ['ven_martin', '', ['suplementos']]]) } });
  assert.deepEqual((await viejo.api('GET', '/buscar?q=colageno')).productos, []);
  r = await b('perfume'); assert.ok(!r.productos.some(p => p.vendedor.nombre === 'Valeria')); assert.ok(!/35200|4250|porcentaje|ven_/.test(JSON.stringify(r.productos)));
  r = await b('sosa'); assert.equal(r.sociedades[0].nombre, 'Pasos del Sur'); assert.equal(r.vendedores[0].nombre, 'Martín');
  r = await b('2910000002'); assert.equal(r.sociedades.length, 1); assert.deepEqual(r.productos, []);
});
test('buscador: mientras escribe no guarda intereses', async () => {
  const x = armar(); await conCliente(x);
  await x.api('GET', '/buscar?q=perf&vivo=1', { uid: 'cli_ana' }); assert.equal(await x.bd.leer('interesesCliente/cli_ana'), null);
  await x.api('GET', '/buscar?q=perfume', { uid: 'cli_ana' }); assert.ok((await x.bd.leer('interesesCliente/cli_ana')).palabras.perfume);
});

test('perfil.html y la red quedan iguales: nombre, foto, ciudad, márgenes y tiendas', async () => {
  const x = armar(), autor = async () => (await x.api('GET', '/inicio')).publicaciones.find(p => p.autor.id === 'vdemolucia01').autor;
  assert.equal((await autor()).nombre, 'Lucía');
  await x.bd.guardar('usuarios/ven_lucia', { nombre: 'Luz', fotoPerfil: 'https://fotos.prueba/luz.jpg', ciudad: 'La Plata', provincia: 'Buenos Aires', configTiendaAll: { ...base['usuarios/ven_lucia'].configTiendaAll, suplementos: { rangos: [{ de: 0, hasta: 999999, porcentaje: 30 }] } } });
  await x.bd.guardar('indicesRed/tiendas', { hechoEn: Date.now(), tiendas: '[["ven_lucia","",["calzados"]]]' });
  const r = await x.api('POST', '/vendedor/sincronizar', { uid: 'ven_lucia', body: {} });
  assert.equal(r.s, 200); assert.equal(r.perfil.nombre, 'Luz'); assert.ok(r.tiendas.some(t => t.id === 'suplementos' && t.activa)); assert.ok(!/porcentaje|whatsappRevendedor|ven_lucia/.test(r.texto));
  const a = await autor(); assert.equal(a.nombre, 'Luz'); assert.equal(a.foto, 'https://fotos.prueba/luz.jpg'); assert.equal(a.ciudad, 'La Plata');
  assert.equal((await x.api('GET', '/perfil/vdemolucia01')).perfil.nombre, 'Luz');
  assert.equal((await x.api('GET', '/buscar?q=colageno')).productos[0].vendedor.nombre, 'Luz', 'la tienda nueva aparece enseguida');
  for (const [uid, s] of [['cli_x', 403], [null, 401]]) assert.equal((await x.api('POST', '/vendedor/sincronizar', { uid, body: {} })).s, s);
  const y = armar({ 'usuarios/ven_lucia': { ...base['usuarios/ven_lucia'], apellido: 'Nueva' } });
  assert.equal((await y.api('GET', '/inicio')).publicaciones[0].autor.apellido, 'Nueva'); assert.equal((await y.bd.leer('perfilesPublicos/vdemolucia01')).apellido, 'Nueva');
});
test('mi ciudad usa la ciudad actual del vendedor', async () => {
  const x = armar({ 'usuarios/ven_lucia': { ...base['usuarios/ven_lucia'], ciudad: 'La Plata', provincia: 'Buenos Aires' } }); await conCliente(x);
  await x.api('POST', '/vendedor/sincronizar', { uid: 'ven_lucia', body: {} });
  assert.ok(!(await x.api('GET', '/inicio?zona=ciudad', { uid: 'cli_ana' })).publicaciones.some(p => p.autor.id === 'vdemolucia01'));
});
test('stock: si se apaga mientras el cliente compra, no se vende', async () => {
  const x = armar(); await conCliente(x); await x.api('GET', '/inicio');
  await x.bd.guardar('configuracionGlobal/stockGlobal', { calzados: { 1: false } });
  const r = await x.api('POST', '/comprar', { uid: 'cli_ana', body: compra() });
  assert.equal(r.ok, false); assert.equal(r.sinStock, true);
});

test('mi perfil: foto de Revende Ways vinculada, la propia gana, y mis tiendas', async () => {
  const FOTO = 'https://pub-prueba.r2.dev/perfiles/ven_lucia/foto-1.jpg';
  const x = armar({ 'usuarios/ven_lucia': { ...base['usuarios/ven_lucia'], fotoPerfil: FOTO } });
  const a = await x.api('POST', '/cuenta', { uid: 'ven_lucia', body: alta });
  assert.equal(a.s, 200, a.error);
  assert.equal(a.cuenta.foto, FOTO); assert.equal(a.cuenta.fotoDeRevendeWays, true);
  assert.equal((await x.bd.leer('perfilesPublicos/' + a.cuenta.perfilId)).foto, FOTO);
  assert.ok(a.tiendas && a.tiendas.vendedor && a.tiendas.lista.length >= 2);
  assert.ok(a.tiendas.lista.every(t => t.id && t.nombre && t.categoria && 'activa' in t && 'promocion' in t));
  assert.ok(a.tiendas.lista.some(t => t.promocion));
  assert.ok(!/rangos|porcentaje|codigoVendedor/.test(JSON.stringify(a.tiendas)));
  const FOTO2 = FOTO.replace('foto-1', 'foto-2');
  await x.bd.guardar('usuarios/ven_lucia', { fotoPerfil: FOTO2 });
  await new Promise(r => setTimeout(r, 25));
  const b = await armar({ 'usuarios/ven_lucia': { ...base['usuarios/ven_lucia'], fotoPerfil: FOTO2 } }).api('POST', '/cuenta', { uid: 'ven_lucia', body: alta });
  assert.equal(b.cuenta.foto, FOTO2);
  const propia = `/fotos/${a.cuenta.perfilId}/yo.jpg`;
  assert.equal((await x.api('PATCH', '/cuenta', { uid: 'ven_lucia', body: { foto: propia } })).cuenta.foto, propia);
  const y = armar({ 'usuarios/ven_lucia': { ...base['usuarios/ven_lucia'], fotoPerfil: 'http://inseguro/x.jpg' } });
  assert.equal((await y.api('POST', '/cuenta', { uid: 'ven_lucia', body: alta })).cuenta.foto, '');
  assert.equal((await conCliente(armar())).tiendas, null);
  const pf = await x.api('GET', '/perfil/vdemolucia01');
  assert.ok(pf.tiendas.some(t => t.promocion));
});
test('publicaciones al día como tienda.html: nombre, foto, combo y promoción', async () => {
  const cambiado = structuredClone(catalogo);
  const p1 = cambiado.calzados.find(p => p.id === 1); p1.nombre = 'Zapatilla NUEVO NOMBRE'; p1.imagen = 'https://img.prueba/nueva.jpg'; p1.caracteristicas = ['Nueva característica'];
  const combo = { ...base['usuarios/ven_lucia/combos/combo_demo1'], nombre: 'Combo renombrado' };
  const x = armar({ 'usuarios/ven_lucia/combos/combo_demo1': combo }, { catalogoBase: async () => cambiado });
  const r = await x.api('GET', '/publicacion/' + PUB_COMBO);
  assert.equal(r.s, 200);
  const prod = r.publicacion.productos.find(p => Number(p.id) === 1);
  assert.equal(prod.nombre, 'Zapatilla NUEVO NOMBRE'); assert.equal(prod.imagen, 'https://img.prueba/nueva.jpg'); assert.deepEqual(prod.caracteristicas, ['Nueva característica']);
  assert.equal(r.publicacion.combo.nombre, 'Combo renombrado');
  const otro = armar({ 'usuarios/ven_lucia/combos/combo_demo1': { ...combo, productos: [combo.productos[0]] } });
  assert.equal((await otro.api('GET', '/publicacion/' + PUB_COMBO)).publicacion.productos.length, 1);
});
test('catálogo base automático: lee tienda.html, guarda copia y resiste errores', async () => {
  const { dependencias } = worker._interno;
  const r2 = new Map();
  const FOTOS = { async get(k) { return r2.has(k) ? { json: async () => JSON.parse(r2.get(k)) } : null; }, async put(k, v) { r2.set(k, v); } };
  const tienda = n => 'const PERFUMES_DATA = [' + Array.from({ length: n }, (_, i) => `{ id: ${i + 1}, nombre: "Perfume ${i + 1}", precio: ${1000 + i}, precioCosto: 1, imagen: "p${i}.jpg" }`).join(',') + '];';
  const original = globalThis.fetch;
  try {
    let respuesta = () => new Response(tienda(10));
    globalThis.fetch = async u => { assert.match(String(u), /tienda\.html/); return respuesta(); };
    const d = () => dependencias({ FOTOS, FIREBASE_PROJECT_ID: 'x' }, {});
    let c = await d().catalogoBase();
    assert.equal(c.perfumes.length, 10); assert.ok(!('precioCosto' in c.perfumes[0]));
    assert.equal(c.perfumes[0].imagen, 'https://tutiendapropia.revendeways.shop/p0.jpg');
    assert.ok(r2.has('sistema/catalogo-base.json'));
    respuesta = () => new Response('caído', { status: 503 });
    assert.equal((await d().catalogoBase()).perfumes.length, 10);
    respuesta = () => new Response(tienda(2));
    assert.equal((await d().catalogoBase()).perfumes.length, 10);
    r2.clear(); respuesta = () => { throw new Error('sin red'); };
    assert.deepEqual(await dependencias({ FOTOS }, { perfumes: [{ id: 9 }] }).catalogoBase(), { perfumes: [{ id: 9 }] });
  } finally { globalThis.fetch = original; }
});

const conFotos = () => armar({}, { catalogoBase: async () => { const c = structuredClone(catalogo); for (const l of Object.values(c)) for (const p of l) { p.imagen = `https://img.prueba/${p.id}.jpg`; p.imagenes = [p.imagen]; } return c; } });
test('vista previa para WhatsApp y Facebook: título, precio, foto y nada privado', async () => {
  const x = conFotos(), { etiquetasVista, paginaCompartida } = worker._interno;
  const v = await x.app.vistaPrevia('/p/' + PUB_COMBO, 'https://wayshop.prueba');
  assert.ok(v && /Combo doble zapatilla · \$92\.000/.test(v.titulo), v && v.titulo);
  assert.match(v.imagen, /^https:\/\//); assert.equal(v.url, 'https://wayshop.prueba/p/' + PUB_COMBO);
  const t = await x.app.vistaPrevia('/t/vdemolucia01/perfumes', 'https://wayshop.prueba');
  assert.ok(t && t.titulo && /Perfumer/.test(t.descripcion));
  assert.equal(await x.app.vistaPrevia('/p/noexiste123', 'https://w'), null);
  assert.equal(await x.app.vistaPrevia('/t/vdemolucia01/inventada', 'https://w'), null);
  const html = etiquetasVista({ titulo: '<script>"x"', descripcion: 'a & b', imagen: 'https://i/x.jpg', url: 'https://w/p/1' });
  assert.ok(html.includes('&lt;script&gt;&quot;x&quot; | Wayshop') && !html.includes('<script>'));
  assert.ok(html.includes('og:image') && html.includes('og:url'));
  for (const m of ['RW-DEMO', 'ven_lucia', '291000', 'inversion', 'ganancia']) assert.ok(!JSON.stringify([v, t]).includes(m), m);
  const ASSETS = { fetch: async r => { assert.equal(new URL(r.url).pathname, '/redsocial'); return new Response('<html><head><title>Viejo</title><script src="config.js"></script></head></html>', { headers: { 'Content-Type': 'text/html' } }); } };
  const r = await paginaCompartida(new Request('https://w/p/x1234567'), { ASSETS }, {}, {}, new URL('https://w/p/x1234567'));
  const cuerpo = await r.text();
  assert.equal(r.status, 404); assert.ok(cuerpo.includes('src="/config.js"') && cuerpo.includes('og:title') && !cuerpo.includes('Viejo'));
});
test('imagen para la historia de Instagram: solo de esa publicación o perfil', async () => {
  const x = conFotos(), original = globalThis.fetch, pedidas = [];
  try {
    globalThis.fetch = async u => { pedidas.push(String(u)); return new Response(new Uint8Array([1, 2, 3]), { headers: { 'Content-Type': 'image/jpeg' } }); };
    const r = await x.app.atender(new Request('https://red.prueba/api/imagen?pub=' + PUB_COMBO, { headers: { Origin: 'https://red.prueba' } }));
    assert.equal(r.status, 200); assert.equal(r.headers.get('Content-Type'), 'image/jpeg'); assert.equal(r.headers.get('Access-Control-Allow-Origin'), 'https://red.prueba');
    assert.deepEqual([...new Uint8Array(await r.arrayBuffer())], [1, 2, 3]);
    assert.equal(pedidas.length, 1); assert.match(pedidas[0], /^https:\/\//);
    assert.equal((await x.api('GET', '/imagen?pub=noexiste1', { uid: null })).s, 404);
    assert.equal((await x.api('GET', '/imagen?u=https://otro.sitio/x.jpg', { uid: null })).s, 404);
    globalThis.fetch = async () => new Response('<html>', { headers: { 'Content-Type': 'text/html' } });
    assert.equal((await x.api('GET', '/imagen?pub=' + PUB_COMBO, { uid: null })).s, 404);
  } finally { globalThis.fetch = original; }
});

const FOTO_DEMO = 'data:image/png;base64,iVBORw0KGgo=';
const propio = (mas = {}) => ({ nombre: 'Remera estampada', descripcion: 'Algodón peinado.\nLavar con agua fría.', caracteristicas: ['100% algodón', ' '], variantes: { tipo: 'talles', opciones: ['S', 'M', 'M', 'L'] }, precio: 15000, antes: 18000, fotos: [FOTO_DEMO], ...mas });
const venta = async (x, uid = 'cli_ana', mas = {}) => { const r = await x.api('POST', '/publicaciones', { uid, body: { tipo: 'venta', titulo: 'Remeras', texto: 'Hago envíos', productos: [propio(mas)] } }); assert.equal(r.s, 200, r.error); return r.publicacion; };
test('vender sin ser de Revende Ways: publicar, validar, agregar productos y stock', async () => {
  const x = armar(); await conCliente(x);
  const p = await venta(x);
  assert.equal(p.tipo, 'venta'); assert.equal(p.titulo, 'Remeras'); assert.equal(p.propios.length, 1);
  const r = p.propios[0];
  assert.deepEqual(r.caracteristicas, ['100% algodón']); assert.deepEqual(r.variantes, { tipo: 'talles', opciones: ['S', 'M', 'L'], sinStock: [] });
  assert.equal(r.pct, 17); assert.equal(r.estado, 'ok'); assert.ok(r.descripcion.includes('\n'));
  for (const [mas, campo] of [[{ nombre: 'x' }, 'nombre'], [{ precio: 0 }, 'precio'], [{ fotos: [] }, 'fotos'], [{ fotos: ['https://otro.sitio/a.jpg'] }, 'fotos']])
    assert.equal((await x.api('POST', '/publicaciones', { uid: 'cli_ana', body: { tipo: 'venta', productos: [propio(mas)] } })).campo, campo);
  assert.equal((await x.api('POST', `/publicaciones/${p.id}/productos`, { uid: 'cli_dos', body: propio() })).s, 403);
  let a = await x.api('POST', `/publicaciones/${p.id}/productos`, { uid: 'cli_ana', body: propio({ nombre: 'Buzo', variantes: { tipo: 'colores', opciones: ['Negro'] } }) });
  assert.equal(a.publicacion.propios.length, 2);
  const ref = 'p:' + a.publicacion.propios[1].pid;
  a = await x.api('PATCH', `/publicaciones/${p.id}/productos/${ref}`, { uid: 'cli_ana', body: { agotado: true } });
  assert.equal(a.publicacion.propios[1].estado, 'sin_stock');
  assert.equal((await x.api('DELETE', `/publicaciones/${p.id}/productos/${ref}`, { uid: 'cli_ana' })).publicacion.propios.length, 1);
  assert.equal((await x.api('DELETE', `/publicaciones/${p.id}/productos/p:${r.pid}`, { uid: 'cli_ana' })).s, 400);
  assert.equal((await x.api('GET', '/publicacion/' + p.id, { uid: null })).publicacion.propios.length, 1);
  assert.ok((await x.api('GET', '/inicio', { uid: null })).publicaciones.some(z => z.id === p.id));
  assert.ok((await x.api('GET', '/buscar?q=remera')).publicaciones.some(z => z.id === p.id));
  const cat = await x.api('GET', `/perfil/${p.autor.id}/catalogo`, { uid: null });
  assert.equal(cat.productos.length, 1); assert.equal(cat.productos[0].ref, 'p:' + r.pid);
});
test('comprar un producto propio: mensaje profesional al WhatsApp de quien publicó', async () => {
  const x = armar(); await conCliente(x); await conCliente(x, 'cli_dos');
  const p = await venta(x), pid = p.propios[0].pid;
  assert.equal((await x.api('POST', '/consultar', { uid: null, body: {} })).s, 401);
  assert.equal((await x.api('POST', '/consultar', { uid: 'cli_ana', body: { publicacion: p.id, items: [{ pid, variante: 'M' }] } })).s, 400);
  assert.match((await x.api('POST', '/consultar', { uid: 'cli_dos', body: { publicacion: p.id, items: [{ pid }] } })).error, /talle/);
  assert.equal((await x.api('POST', '/consultar', { uid: 'cli_dos', body: { publicacion: p.id, items: [{ pid, variante: 'XXL' }] } })).s, 400);
  const r = await x.api('POST', '/consultar', { uid: 'cli_dos', body: { publicacion: p.id, items: [{ pid, variante: 'M', cantidad: 2 }] } });
  assert.equal(r.s, 200, r.error);
  assert.match(r.whatsapp, /^https:\/\/wa\.me\/5492914991124\?text=/);
  const msg = decodeURIComponent(r.whatsapp.split('text=')[1]);
  assert.match(msg, /^¡Hola, Ana! Soy Ana y vengo desde Wayshop\./);
  assert.ok(msg.includes('• Remera estampada (Talle: M) × 2: $30.000') && msg.includes('/p/' + p.id) && !msg.includes('Gómez'));
  await x.api('PATCH', `/publicaciones/${p.id}/productos/p:${pid}`, { uid: 'cli_ana', body: { agotado: true } });
  assert.equal((await x.api('POST', '/consultar', { uid: 'cli_dos', body: { publicacion: p.id, items: [{ pid, variante: 'M' }] } })).s, 409);
});
test('Revende Ways: título, agregar productos de la tienda y comprar seleccionados', async () => {
  const x = armar();
  const r = await x.api('POST', '/publicaciones', { uid: 'ven_lucia', body: { como: 'vendedor', tipo: 'productos', tienda: 'calzados', titulo: 'Zapatillas de temporada', productos: [{ cat: 'calzados', id: 1 }], texto: 'Llegaron' } });
  assert.equal(r.s, 200, r.error); assert.equal(r.publicacion.titulo, 'Zapatillas de temporada');
  const id = r.publicacion.id;
  const a = await x.api('POST', `/publicaciones/${id}/productos`, { uid: 'ven_lucia', body: { productos: [{ cat: 'calzados', id: 2 }, { cat: 'calzados', id: 1 }] } });
  assert.equal(a.s, 200, a.error); assert.equal(a.publicacion.productos.length, 2);
  assert.equal((await x.api('POST', `/publicaciones/${id}/productos`, { uid: 'ven_lucia', body: { productos: [{ cat: 'perfumes', id: 2 }] } })).s, 400);
  await conCliente(x);
  const b = compra({ publicacion: id, items: [{ cat: 'calzados', id: 1, seleccion: { talle: '40' } }, { cat: 'calzados', id: 2, seleccion: { talle: '41' } }] });
  delete b.cat; delete b.id; delete b.seleccion;
  const c = await x.api('POST', '/comprar', { uid: 'cli_ana', body: b });
  assert.equal(c.s, 200, c.error);
  const ped = await x.bd.leer('pedidosRed/' + c.pedido);
  assert.ok(ped); assert.equal(ped.items.length, 2); assert.ok(ped.items.some(i => /Celeste/.test(i.nombre)));
  assert.match(c.whatsapp, /^https:\/\/wa\.me\//);
  const d = compra({ publicacion: id, items: [{ cat: 'calzados', id: 3, seleccion: { talle: '40' } }] }); delete d.cat; delete d.id;
  assert.equal((await x.api('POST', '/comprar', { uid: 'cli_ana', body: d })).s, 400);
});
test('me gusta, comentarios de hasta 300 caracteres, guardados y denuncias', async () => {
  const x = armar(); await conCliente(x); await conCliente(x, 'cli_dos');
  const p = await venta(x);
  assert.equal((await x.api('POST', `/publicaciones/${p.id}/megusta`, { uid: null })).s, 401);
  let m = await x.api('POST', `/publicaciones/${p.id}/megusta`, { uid: 'cli_dos' }); assert.deepEqual([m.meGusta, m.total], [true, 1]);
  assert.deepEqual((await x.api('GET', `/megusta?pubs=${p.id},${PUB_COMBO}`, { uid: 'cli_dos' })).mios, [p.id]);
  m = await x.api('POST', `/publicaciones/${p.id}/megusta`, { uid: 'cli_dos' }); assert.deepEqual([m.meGusta, m.total], [false, 0]);
  await x.api('POST', `/publicaciones/${p.id}/megusta`, { uid: 'cli_dos' });
  assert.equal((await x.api('GET', '/publicacion/' + p.id, { uid: null })).publicacion.meGusta, 1);
  assert.equal((await x.api('POST', `/publicaciones/${p.id}/comentarios`, { uid: 'cli_dos', body: { texto: 'a'.repeat(301) } })).s, 400);
  assert.equal((await x.api('POST', `/publicaciones/${p.id}/comentarios`, { uid: 'cli_dos', body: { texto: '   ' } })).s, 400);
  const c1 = await x.api('POST', `/publicaciones/${p.id}/comentarios`, { uid: 'cli_dos', body: { texto: '¿Hacen envíos a Punta Alta? <b>hola</b>' } });
  assert.equal(c1.s, 200, c1.error); assert.equal(c1.total, 1);
  const pausa = () => new Promise(r => setTimeout(r, 3));
  await pausa(); await x.api('POST', `/publicaciones/${p.id}/comentarios`, { uid: 'cli_ana', body: { texto: 'Sí, coordinamos por WhatsApp' } });
  await pausa(); await x.api('POST', `/publicaciones/${p.id}/comentarios`, { uid: 'cli_dos', body: { texto: 'é'.repeat(300) } });
  let l = await x.api('GET', `/publicaciones/${p.id}/comentarios`, { uid: null });
  assert.equal(l.total, 3); assert.equal(l.comentarios.length, 2); assert.ok(l.comentarios.every(z => !z.puedeBorrar));
  l = await x.api('GET', `/publicaciones/${p.id}/comentarios?todos=1`, { uid: 'cli_ana' });
  assert.equal(l.comentarios.length, 3); assert.ok(l.comentarios.every(z => z.puedeBorrar)); assert.equal(l.comentarios[0].texto, '¿Hacen envíos a Punta Alta? <b>hola</b>');
  await conCliente(x, 'cli_tres');
  assert.equal((await x.api('DELETE', '/comentarios/' + c1.comentario.id, { uid: 'cli_tres' })).s, 403);
  assert.equal((await x.api('DELETE', '/comentarios/' + c1.comentario.id, { uid: 'cli_ana' })).s, 200);
  assert.equal((await x.api('GET', '/publicacion/' + p.id, { uid: null })).publicacion.comentarios, 2);
  const c2 = (await x.api('GET', `/publicaciones/${p.id}/comentarios?todos=1`)).comentarios.find(z => z.texto.startsWith('é'));
  for (let i = 0; i < 5; i++) { const u = 'den_' + i; await conCliente(x, u); assert.equal((await x.api('POST', `/comentarios/${c2.id}/denunciar`, { uid: u, body: {} })).s, 200); }
  assert.equal((await x.api('GET', `/publicaciones/${p.id}/comentarios?todos=1`)).total, 1);
  const ref = 'p:' + p.propios[0].pid;
  assert.equal((await x.api('POST', '/guardados', { uid: 'cli_dos', body: { publicacion: p.id, ref } })).guardado, true);
  assert.equal((await x.api('GET', '/guardados', { uid: 'cli_dos' })).productos[0].nombre, 'Remera estampada');
  assert.equal((await x.api('POST', '/guardados', { uid: 'cli_dos', body: { publicacion: p.id, ref: 'cualquiera' } })).s, 400);
  assert.equal((await x.api('POST', '/guardados', { uid: 'cli_dos', body: { publicacion: p.id, ref } })).guardado, false);
  assert.equal((await x.api('POST', '/denuncias', { uid: 'cli_dos', body: { publicacion: p.id, producto: ref, motivo: 'Producto prohibido' } })).s, 200);
  assert.equal((await x.bd.leer(`denuncias/${p.id}_cli_dos`)).producto, ref);
  await x.api('DELETE', '/cuenta', { uid: 'cli_dos' });
  assert.equal((await x.api('GET', `/publicaciones/${p.id}/comentarios?todos=1`)).total, 1);
});
test('fotos: un vendedor sube desde perfil.html sin cuenta de cliente', async () => {
  const fotos = new Map(), x = armar({}, { fotos: { async guardar(n) { fotos.set(n, 1); return '/fotos/' + n; } } });
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0, 1]);
  const r = await x.app.atender(new Request('https://red.prueba/api/fotos?perfil=vendedor', { method: 'POST', headers: { Authorization: 'Bearer demo:ven_lucia' }, body: png }));
  const j = await r.json(); assert.equal(r.status, 200, j.error); assert.match(j.url, /^\/fotos\/vdemolucia01\//);
});

test('stock por variante: se ve tachada, no se compra y sin ninguna queda sin stock', async () => {
  const x = armar(); await conCliente(x); await conCliente(x, 'cli_dos');
  const p = await venta(x), ref = 'p:' + p.propios[0].pid, pid = p.propios[0].pid;
  let r = await x.api('PATCH', `/publicaciones/${p.id}/productos/${ref}`, { uid: 'cli_ana', body: { sinStock: ['M', 'XXL', 'M'] } });
  assert.deepEqual(r.publicacion.propios[0].variantes.sinStock, ['M']); assert.equal(r.publicacion.propios[0].estado, 'ok');
  assert.equal((await x.api('POST', '/consultar', { uid: 'cli_dos', body: { publicacion: p.id, items: [{ pid, variante: 'M' }] } })).s, 409);
  assert.equal((await x.api('POST', '/consultar', { uid: 'cli_dos', body: { publicacion: p.id, items: [{ pid, variante: 'S' }] } })).s, 200);
  r = await x.api('PATCH', `/publicaciones/${p.id}/productos/${ref}`, { uid: 'cli_ana', body: { sinStock: ['S', 'M', 'L'] } });
  assert.equal(r.publicacion.propios[0].estado, 'sin_stock');
  assert.equal((await x.api('POST', '/consultar', { uid: 'cli_dos', body: { publicacion: p.id, items: [{ pid, variante: 'S' }] } })).s, 409);
  r = await x.api('PATCH', `/publicaciones/${p.id}/productos/${ref}`, { uid: 'cli_ana', body: { sinStock: [] } });
  assert.equal(r.publicacion.propios[0].estado, 'ok');
  assert.equal((await x.api('PATCH', `/publicaciones/${p.id}/productos/${ref}`, { uid: 'cli_dos', body: { sinStock: [] } })).s, 403);
});
test('vista previa de un producto propio: su título, su precio y su foto', async () => {
  const x = armar(), yo = await conCliente(x), foto = `/fotos/${yo.cuenta.perfilId}/remera.jpg`;
  const p = await venta(x, 'cli_ana', { fotos: [foto] });
  const v = await x.app.vistaPrevia('/p/' + p.id, 'https://wayshop.prueba');
  assert.match(v.titulo, /^Remera estampada · \$15\.000$/); assert.equal(v.imagen, 'https://wayshop.prueba' + foto); assert.match(v.descripcion, /Hago envíos/);
});
test('tienda compartida: colores de Configurar mi tienda, me gusta a la tienda y a la foto', async () => {
  const FOTO = 'https://pub.r2.dev/perfiles/ven_lucia/foto-1.jpg';
  const u = { ...base['usuarios/ven_lucia'], fotoPerfil: FOTO,
    configTiendaAll: { ...base['usuarios/ven_lucia'].configTiendaAll, calzados: { ...base['usuarios/ven_lucia'].configTiendaAll.calzados, colorTienda: '#dd5fbb' } },
    coloresExtraTienda: { calzados: { colorFondo: '#D3E5EE', colorContorno: '#DD5FBB', colorNombre: 'red;background:url(x)', colorPrecio: '#0066FF' } } };
  const x = armar({ 'usuarios/ven_lucia': u }); await conCliente(x); await conCliente(x, 'cli_dos');
  await x.api('GET', '/perfil/vdemolucia01', { uid: 'ven_lucia' });
  let r = await x.api('GET', '/perfil/vdemolucia01/tienda/calzados', { uid: null });
  assert.deepEqual(r.colores, { principal: '#DD5FBB', fondo: '#D3E5EE', contorno: '#DD5FBB', nombre: '', precio: '#0066FF' });
  assert.deepEqual(r.meGusta, { tienda: { total: 0, mio: false }, foto: { total: 0, mio: false } });
  assert.equal((await x.api('POST', '/perfil/vdemolucia01/megusta', { uid: null, body: { que: 'tienda', tienda: 'calzados' } })).s, 401);
  let m = await x.api('POST', '/perfil/vdemolucia01/megusta', { uid: 'cli_ana', body: { que: 'tienda', tienda: 'calzados' } });
  assert.deepEqual([m.meGusta, m.total], [true, 1]);
  await x.api('POST', '/perfil/vdemolucia01/megusta', { uid: 'cli_dos', body: { que: 'tienda', tienda: 'calzados' } });
  m = await x.api('POST', '/perfil/vdemolucia01/megusta', { uid: 'cli_ana', body: { que: 'foto' } }); assert.deepEqual([m.meGusta, m.total], [true, 1]);
  r = await x.api('GET', '/perfil/vdemolucia01/tienda/calzados', { uid: 'cli_ana' });
  assert.deepEqual(r.meGusta, { tienda: { total: 2, mio: true }, foto: { total: 1, mio: true } });
  m = await x.api('POST', '/perfil/vdemolucia01/megusta', { uid: 'cli_ana', body: { que: 'tienda', tienda: 'calzados' } }); assert.deepEqual([m.meGusta, m.total], [false, 1]);
  assert.equal((await x.api('POST', '/perfil/vdemolucia01/megusta', { uid: 'cli_ana', body: { que: 'tienda', tienda: 'inventada' } })).s, 409);
  const y = armar({ 'usuarios/ven_lucia': { ...u, fotoPerfil: FOTO.replace('foto-1', 'foto-2') } });
  await y.api('GET', '/perfil/vdemolucia01', { uid: 'ven_lucia' });
  assert.equal((await y.api('GET', '/perfil/vdemolucia01/tienda/calzados', { uid: null })).meGusta.foto.total, 0);
});
test('buscador de la tienda: predice desde las primeras letras, por talle y con errores', async () => {
  const x = armar();
  const t = async q => (await x.api('GET', '/perfil/vdemolucia01/tienda/calzados?q=' + encodeURIComponent(q), { uid: null }));
  assert.equal((await t('za')).total, 2); assert.equal((await t('zap')).total, 2);
  assert.ok((await t('zap')).sugerencias.length >= 1);
  assert.equal((await t('zapatila')).total, 2);
  const c = await t('cele'); assert.equal(c.total, 1); assert.match(c.productos[0].nombre, /Celeste/);
  assert.equal((await t('41')).total, 2);
  assert.equal((await t('xyzq')).total, 0);
  assert.equal((await t('')).sugerencias, undefined);
});

test('nombre completo, Cliente o Vendedor y hasta 4 fotos por producto', async () => {
  const x = armar(); const r = await conCliente(x);
  const p = await x.api('PATCH', '/cuenta', { uid: 'cli_ana', body: { rol: 'vendedor' } }); assert.equal(p.s, 200, p.error);
  const f = await x.api('GET', '/perfil/' + r.cuenta.perfilId);
  assert.deepEqual([f.perfil.nombre, f.perfil.apellido, f.perfil.rol], ['Ana', 'Gómez', 'vendedor']);
  assert.ok((await x.api('GET', '/vendedores')).vendedores.some(v => v.id === r.cuenta.perfilId));
  assert.equal((await x.api('GET', '/perfil/vdemolucia01')).perfil.rol, 'vendedor');
  const v = await venta(x, 'cli_ana', { fotos: [1, 2, 3, 4, 5, 6].map(() => FOTO_DEMO) });
  assert.equal(v.propios[0].fotos.length, 4);
});
test('notificaciones: me gusta, comentarios, compartidos y consultas', async () => {
  const x = armar(); await conCliente(x); await conCliente(x, 'cli_dos');
  const p = await venta(x);
  assert.equal((await x.api('GET', '/notificaciones', { uid: null })).s, 401);
  await x.api('POST', `/publicaciones/${p.id}/megusta`, { uid: 'cli_dos' });
  await x.api('POST', `/publicaciones/${p.id}/megusta`, { uid: 'cli_dos' });
  await x.api('POST', `/publicaciones/${p.id}/megusta`, { uid: 'cli_dos' });
  await x.api('POST', `/publicaciones/${p.id}/megusta`, { uid: 'cli_ana' });
  await x.api('POST', `/publicaciones/${p.id}/comentarios`, { uid: 'cli_dos', body: { texto: '¿Tenés talle M?' } });
  await x.api('POST', '/compartidos', { uid: 'cli_dos', body: { publicacion: p.id } });
  await x.api('POST', '/compartidos', { uid: 'cli_dos', body: { publicacion: p.id } });
  assert.equal((await x.api('POST', '/compartidos', { uid: null, body: { publicacion: p.id } })).s, 200);
  const c = await x.api('POST', '/consultar', { uid: 'cli_dos', body: { publicacion: p.id, items: [{ pid: p.propios[0].pid, variante: 'M' }] } }); assert.equal(c.s, 200, c.error);
  let n = await x.api('GET', '/notificaciones', { uid: 'cli_ana' });
  assert.deepEqual(n.notificaciones.map(z => z.accion).sort(), ['comentario', 'compartio_pub', 'megusta_pub', 'pedido']);
  assert.equal(n.sinLeer, 4); assert.equal(n.notificaciones[0].autor.apellido, 'Gómez'); assert.equal(n.notificaciones.find(z => z.accion === 'comentario').texto, '¿Tenés talle M?');
  assert.ok(n.notificaciones.every(z => z.pub === p.id && z.titulo === 'Remeras'));
  assert.equal((await x.api('GET', '/notificaciones/cuantas', { uid: 'cli_ana' })).sinLeer, 4);
  assert.equal((await x.api('GET', '/notificaciones/cuantas', { uid: null })).sinLeer, 0);
  await x.api('POST', '/notificaciones/leidas', { uid: 'cli_ana' });
  assert.equal((await x.api('GET', '/notificaciones/cuantas', { uid: 'cli_ana' })).sinLeer, 0);
  await x.api('POST', '/perfil/vdemolucia01/megusta', { uid: 'cli_dos', body: { que: 'tienda', tienda: 'calzados' } });
  await x.api('POST', '/compartidos', { uid: 'cli_dos', body: { vendedor: 'vdemolucia01', tienda: 'calzados' } });
  n = await x.api('GET', '/notificaciones', { uid: 'ven_lucia' }); assert.equal(n.s, 200, n.error);
  assert.deepEqual(n.notificaciones.map(z => z.accion).sort(), ['compartio_tienda', 'megusta_tienda']);
  assert.ok(n.notificaciones.every(z => z.tienda === 'calzados' && z.vendedor === 'vdemolucia01' && z.tiendaNombre));
  await x.api('DELETE', '/cuenta', { uid: 'cli_ana' });
  assert.equal((await x.bd.consultar('notificacionesRed', { donde: { uid: 'cli_ana' } })).length, 0);
});
test('inicio para vos, más recientes por distancia y vendedores sugeridos', async () => {
  const x = armar(); await conCliente(x, 'cli_dos');
  const combo = await x.api('GET', '/publicacion/' + PUB_COMBO);
  const autor = combo.publicacion.autor.id;
  for (const [m, r, body] of [['POST', `/publicaciones/${PUB_COMBO}/megusta`], ['POST', '/compartidos', { publicacion: PUB_COMBO }], ['POST', '/guardados', { publicacion: PUB_COMBO, ref: `r:${combo.publicacion.productos[0].cat}:${combo.publicacion.productos[0].id}` }]])
    assert.equal((await x.api(m, r, { uid: 'cli_dos', body })).s, 200, r);
  const pt = await x.api('GET', '/inicio?zona=parati', { uid: 'cli_dos' }); assert.equal(pt.s, 200, pt.error);
  assert.equal(pt.publicaciones[0].autor.id, autor);
  assert.equal((await x.api('GET', '/inicio?zona=parati', { uid: null })).s, 200);
  const rec = await x.api('GET', '/inicio?zona=recientes&km=pais', { uid: null }); assert.equal(rec.s, 200, rec.error);
  assert.ok(rec.publicaciones.length && rec.publicaciones.every(p => p.tipo !== 'cliente'));
  const pts = p => p.meGusta + 2 * p.comentarios;
  for (let i = 1; i < rec.publicaciones.length; i++) { const [a, b] = [rec.publicaciones[i - 1], rec.publicaciones[i]]; assert.ok(pts(a) >= pts(b) || a.id < b.id, 'orden del feed'); }
  assert.equal((await x.api('GET', '/inicio?zona=recientes&km=25', { uid: null })).s, 401);
  assert.equal((await x.api('GET', '/inicio?zona=recientes&km=ciudad', { uid: 'lector' })).completarCiudad, true);
  const cerca = await x.api('GET', '/inicio?zona=recientes&km=25', { uid: 'cli_dos' }); assert.equal(cerca.s, 200, cerca.error);
  assert.ok(cerca.publicaciones.every(p => p.autor.km === undefined || p.autor.km <= 25));
  const s = await x.api('GET', '/sugeridos', { uid: 'cli_dos' }); assert.equal(s.s, 200, s.error);
  assert.ok(s.vendedores.length > 0 && s.vendedores.length <= 8); assert.equal(s.vendedores[0].vendedor.id, autor);
  assert.ok(s.vendedores.every(v => v.fotos.length >= 1 && v.fotos.length <= 4 && v.vendedor.nombre));
  assert.ok(!s.texto.includes('precioCosto'));
});
test('tiendas ocultas, guardar publicación y estética del catálogo', async () => {
  const x = armar(); await conCliente(x);
  let r = await x.api('POST', '/vendedor/tiendas/visibilidad', { uid: 'ven_lucia', body: { tienda: 'perfumes', visible: false } }); assert.equal(r.s, 200, r.error); assert.equal(r.visible, false);
  assert.ok(!(await x.api('GET', '/perfil/vdemolucia01', { uid: 'cli_ana' })).tiendas.some(t => t.id === 'perfumes'));
  assert.ok((await x.api('GET', '/perfil/vdemolucia01', { uid: 'ven_lucia' })).tiendas.find(t => t.id === 'perfumes').oculta);
  assert.equal((await x.api('GET', '/perfil/vdemolucia01/tienda/perfumes', { uid: 'cli_ana' })).s, 404);
  assert.equal(await x.app.vistaPrevia('/t/vdemolucia01/perfumes', 'https://w'), null);
  assert.equal((await x.api('POST', '/vendedor/tiendas/visibilidad', { uid: 'cli_ana', body: { tienda: 'perfumes', visible: true } })).s, 403);
  await x.api('POST', '/vendedor/tiendas/visibilidad', { uid: 'ven_lucia', body: { tienda: 'perfumes', visible: true } });
  assert.equal((await x.api('GET', '/perfil/vdemolucia01/tienda/perfumes', { uid: 'cli_ana' })).s, 200);
  assert.equal((await x.api('POST', '/guardados', { uid: 'cli_ana', body: { publicacion: PUB_COMBO, ref: 'pub' } })).guardado, true);
  const g = await x.api('GET', '/guardados', { uid: 'cli_ana' }); assert.deepEqual(g.publicaciones.map(p => p.id), [PUB_COMBO]); assert.deepEqual(g.productos, []);
  const a = await x.api('GET', '/cuenta', { uid: 'cli_ana' }), mio = a.cuenta.perfilId;
  assert.equal((await x.api('PATCH', `/perfil/${mio}/estetica`, { uid: 'cli_dos', body: { nombre: 'X' } })).s, 403);
  r = await x.api('PATCH', `/perfil/${mio}/estetica`, { uid: 'cli_ana', body: { nombre: 'Ana Deco', colores: { principal: '#a8d8c8', fondo: 'rojo', precio: '#335577' } } }); assert.equal(r.s, 200, r.error);
  assert.deepEqual(r.estetica, { nombre: 'Ana Deco', colores: { principal: '#A8D8C8', precio: '#335577' } });
  r = await x.api('PATCH', `/perfil/${mio}/estetica`, { uid: 'cli_ana', body: { nombre: 'Ana Deco', colores: { principal: '#a8d8c8', precio: '#335577', pagina: '#f4f9ff', boton: '#123456', otro: '#000000' } } }); assert.equal(r.s, 200, r.error);
  assert.deepEqual(r.estetica.colores, { principal: '#A8D8C8', pagina: '#F4F9FF', precio: '#335577', boton: '#123456' });
  r = await x.api('PATCH', `/perfil/${mio}/estetica`, { uid: 'cli_ana', body: { nombre: 'Ana Deco', colores: { principal: '#a8d8c8', precio: '#335577' } } }); assert.equal(r.s, 200, r.error);
  await venta(x);
  const c = await x.api('GET', `/perfil/${mio}/catalogo`, { uid: null }); assert.equal(c.s, 200, c.error);
  assert.equal(c.estetica.nombre, 'Ana Deco'); assert.equal(c.productos.length, 1); assert.equal(c.mio, false); assert.equal(c.perfil.apellido, 'Gómez');
  const cv = await x.api('GET', '/perfil/vdemolucia01/catalogo', { uid: null }); assert.ok(cv.tiendas.length > 0 && cv.productos.length > 0);
  const vp = await x.app.vistaPrevia('/c/' + mio, 'https://w'); assert.equal(vp.titulo, 'Ana Deco'); assert.equal(vp.url, 'https://w/c/' + mio);
});
test('comentarios: me gusta, respuestas con etiqueta y avisos', async () => {
  const x = armar(); await conCliente(x); await conCliente(x, 'cli_dos'); await conCliente(x, 'cli_tres');
  const p = await venta(x);
  const c1 = (await x.api('POST', `/publicaciones/${p.id}/comentarios`, { uid: 'cli_dos', body: { texto: '¿Hay talle L?' } })).comentario;
  const r = await x.api('POST', `/publicaciones/${p.id}/comentarios`, { uid: 'cli_tres', body: { texto: 'Yo también quiero saber', responde: c1.id } }); assert.equal(r.s, 200, r.error);
  assert.equal(r.comentario.menciona.id, c1.autor.id); assert.equal(r.comentario.responde, c1.id);
  let m = await x.api('POST', `/comentarios/${c1.id}/megusta`, { uid: 'cli_ana' }); assert.deepEqual([m.meGusta, m.total], [true, 1]);
  await x.api('POST', `/comentarios/${c1.id}/megusta`, { uid: 'cli_ana' }); await x.api('POST', `/comentarios/${c1.id}/megusta`, { uid: 'cli_ana' });
  const l = await x.api('GET', `/publicaciones/${p.id}/comentarios?todos=1`, { uid: 'cli_ana' });
  const k1 = l.comentarios.find(z => z.id === c1.id), k2 = l.comentarios.find(z => z.id !== c1.id);
  assert.equal(k1.meGusta, 1); assert.equal(k1.meGustaMio, true); assert.equal(k2.menciona.nombre, 'Ana');
  const n2 = (await x.api('GET', '/notificaciones', { uid: 'cli_dos' })).notificaciones.map(z => z.accion).sort();
  assert.deepEqual(n2, ['megusta_com', 'respuesta']);
  assert.deepEqual((await x.api('GET', '/notificaciones', { uid: 'cli_ana' })).notificaciones.map(z => z.accion).sort(), ['comentario', 'comentario']);
});
test('una consulta avisa a vendedores que tienen lo que se busca, y el panel de gestión', async () => {
  const x = armar(); await conCliente(x);
  const r = await x.api('POST', '/publicaciones', { uid: 'cli_ana', body: { texto: 'Busco zapatillas urbanas talle 40' } }); assert.equal(r.s, 200, r.error);
  const n = await x.api('GET', '/notificaciones', { uid: 'ven_lucia' }); assert.equal(n.s, 200, n.error);
  const a = n.notificaciones.find(z => z.accion === 'consulta_match'); assert.ok(a); assert.equal(a.pub, r.publicacion.id); assert.match(a.titulo, /zapatillas/);
  await x.api('POST', '/publicaciones', { uid: 'cli_ana', body: { texto: 'Alguien que arregle heladeras' } });
  assert.equal((await x.api('GET', '/notificaciones', { uid: 'ven_lucia' })).notificaciones.filter(z => z.accion === 'consulta_match').length, 1);
  await venta(x);
  const pn = await x.api('GET', '/panel', { uid: 'cli_ana' }); assert.equal(pn.s, 200, pn.error);
  assert.equal(pn.numeros.publicaciones, 3); assert.equal(pn.numeros.productos, 1); assert.equal(pn.esVendedorRW, false);
  assert.equal((await x.api('GET', '/panel', { uid: null })).s, 401);
});
test('seguir, me gusta del perfil y del catálogo, y opciones del catálogo del vendedor', async () => {
  const x = armar(); await conCliente(x); await conCliente(x, 'cli_dos');
  const ana = (await x.api('GET', '/cuenta', { uid: 'cli_ana' })).cuenta.perfilId;
  let r = await x.api('POST', `/perfil/${ana}/seguir`, { uid: 'cli_dos' }); assert.equal(r.s, 200, r.error); assert.deepEqual([r.sigo, r.seguidores], [true, 1]);
  assert.equal((await x.api('POST', `/perfil/${ana}/seguir`, { uid: 'cli_ana' })).s, 400);
  let pf = await x.api('GET', '/perfil/' + ana, { uid: 'cli_dos' }); assert.deepEqual([pf.seguir.seguidores, pf.seguir.sigo], [1, true]);
  const dos = (await x.api('GET', '/cuenta', { uid: 'cli_dos' })).cuenta.perfilId;
  assert.equal((await x.api('GET', '/perfil/' + dos)).seguir.siguiendo, 1);
  assert.deepEqual((await x.api('GET', `/siguiendo?perfiles=${ana},vdemolucia01`, { uid: 'cli_dos' })).sigo, [ana]);
  assert.deepEqual((await x.api('GET', `/perfil/${ana}/seguidores`)).perfiles.map(z => z.id), [dos]);
  assert.deepEqual((await x.api('GET', `/perfil/${dos}/seguidores?tipo=siguiendo`)).perfiles.map(z => z.id), [ana]);
  await x.api('POST', `/perfil/${ana}/seguir`, { uid: 'cli_dos' }); await x.api('POST', `/perfil/${ana}/seguir`, { uid: 'cli_dos' });
  r = await x.api('POST', `/perfil/${ana}/megusta`, { uid: 'cli_dos', body: { que: 'perfil' } }); assert.equal(r.s, 200, r.error); assert.equal(r.total, 1);
  const cat = await x.api('GET', `/perfil/${ana}/catalogo`, { uid: 'cli_dos' }); assert.deepEqual([cat.meGusta.perfil.total, cat.meGusta.perfil.mio], [1, true]); assert.equal(cat.seguir.sigo, true);
  r = await x.api('POST', `/perfil/${ana}/megusta`, { uid: 'cli_dos', body: { que: 'catalogo' } }); assert.equal(r.total, 0);
  await x.api('POST', `/perfil/${ana}/megusta`, { uid: 'cli_dos', body: { que: 'catalogo' } });
  assert.equal((await x.api('POST', `/perfil/${ana}/megusta`, { uid: 'cli_ana', body: { que: 'perfil' } })).s, 400);
  const n = (await x.api('GET', '/notificaciones', { uid: 'cli_ana' })).notificaciones.map(z => z.accion).sort();
  assert.deepEqual(n, ['megusta_catalogo', 'megusta_perfil', 'seguir']);
  const o = await x.api('GET', '/perfil/vdemolucia01/catalogos?t=perfumes', { uid: null }); assert.equal(o.s, 200, o.error);
  assert.ok(o.opciones.length >= 2); assert.deepEqual([o.opciones[0].tipo, o.opciones[0].tienda], ['tienda', 'perfumes']);
  await venta(x);
  const oa = await x.api('GET', `/perfil/${ana}/catalogos`); assert.deepEqual(oa.opciones.map(z => [z.tipo, z.perfil, z.productos]), [['propios', ana, 1]]);
  const pt = await x.api('GET', '/inicio?zona=parati', { uid: 'cli_dos' }); assert.equal(pt.publicaciones[0].autor.id, ana);
});
test('tiempo o cantidad disponible, solo misma ciudad, favoritos, comentarios del perfil, uso de hoy, experiencias y ranking', async () => {
  const pausa = () => new Promise(z => setTimeout(z, 3));
  const x = armar(); await conCliente(x); await conCliente(x, 'cli_dos');
  let r = await x.api('POST', '/publicaciones', { uid: 'cli_ana', body: { tipo: 'venta', titulo: 'Velas', texto: 'x', productos: [propio({ variantes: null })], disponible: { modo: 'cantidad', cantidad: 2 } } });
  assert.equal(r.s, 200, r.error); const pc = r.publicacion; assert.deepEqual(pc.disponible, { modo: 'cantidad', quedan: 2 });
  const pid = pc.propios[0].pid;
  assert.equal((await x.api('POST', '/consultar', { uid: 'cli_dos', body: { publicacion: pc.id, items: [{ pid, cantidad: 3 }] } })).s, 409);
  r = await x.api('POST', '/consultar', { uid: 'cli_dos', body: { publicacion: pc.id, items: [{ pid, cantidad: 2 }] } }); assert.equal(r.s, 200, r.error);
  assert.equal((await x.api('GET', '/publicacion/' + pc.id, { uid: null })).s, 404);
  assert.ok(!(await x.api('GET', '/inicio', { uid: null })).publicaciones.some(p => p.id === pc.id));
  const mias = await x.api('GET', `/perfil/${pc.autor.id}/publicaciones`, { uid: 'cli_ana' }); assert.equal(mias.publicaciones.find(p => p.id === pc.id).estado, 'finalizada');
  await pausa();
  r = await x.api('POST', '/publicaciones', { uid: 'cli_ana', body: { tipo: 'venta', titulo: 'Tazas', texto: 'x', productos: [propio()], disponible: { modo: 'tiempo', dias: 3 } } });
  assert.equal(r.s, 200, r.error); const pt = r.publicacion; assert.equal(pt.disponible.modo, 'tiempo'); assert.ok(pt.disponible.hasta > Date.now() + 2.9 * 864e5);
  assert.equal((await x.api('POST', '/publicaciones', { uid: 'cli_ana', body: { tipo: 'venta', titulo: 'T', productos: [propio()], disponible: { modo: 'tiempo', dias: 0 } } })).s, 400);
  await x.bd.guardar('publicaciones/' + pt.id, { dispHasta: Date.now() - 1000 });
  assert.equal((await x.api('GET', '/publicacion/' + pt.id, { uid: null })).s, 404);
  await pausa();
  const ps = await venta(x); assert.equal(ps.disponible, undefined);
  const n1 = await x.api('GET', `/perfil/${ps.autor.id}/publicaciones?n=2`, { uid: 'cli_ana' }); assert.equal(n1.publicaciones.length, 2); assert.equal(n1.publicaciones[0].id, ps.id); assert.equal(n1.siguiente, 2);
  const n2 = await x.api('GET', `/perfil/${ps.autor.id}/publicaciones?n=6&orden=antiguas`, { uid: 'cli_ana' }); assert.equal(n2.publicaciones[0].id, pc.id);
  const pa = await x.api('POST', '/cuenta', { uid: 'cli_pa', body: { ...alta, ciudad: 'punta alta' } }); assert.equal(pa.s, 200, pa.error);
  const otra = await x.api('POST', '/consultar', { uid: 'cli_pa', body: { publicacion: ps.id, items: [{ pid: ps.propios[0].pid, variante: 'M' }] } });
  assert.equal(otra.s, 403, otra.error); assert.equal(otra.otraCiudad, true);
  const rw = await x.api('POST', '/comprar', { uid: 'cli_pa', body: compra() }); assert.equal(rw.s, 403, rw.error); assert.equal(rw.otraCiudad, true);
  assert.equal((await x.api('POST', '/perfil/vdemocarla01/favorito', { uid: 'cli_ana' })).favorito, true);
  assert.equal((await x.api('GET', '/perfil/vdemocarla01', { uid: 'cli_ana' })).favorito, true);
  assert.deepEqual((await x.api('GET', '/favoritos', { uid: 'cli_ana' })).perfiles.map(p => p.id), ['vdemocarla01']);
  assert.equal((await x.api('POST', '/perfil/vdemocarla01/favorito', { uid: 'cli_ana' })).favorito, false);
  assert.equal((await x.api('POST', `/perfil/${ps.autor.id}/favorito`, { uid: 'cli_ana' })).s, 400);
  assert.equal((await x.api('POST', '/perfil/vdemocarla01/denunciar', { uid: 'cli_ana', body: { motivo: 'Es una estafa' } })).ok, true);
  assert.equal((await x.api('POST', '/perfil/vdemocarla01/denunciar', { uid: 'cli_ana', body: {} })).repetida, true);
  assert.equal((await x.api('POST', `/perfil/${ps.autor.id}/denunciar`, { uid: 'cli_ana', body: {} })).s, 400);
  const anaId = ps.autor.id;
  assert.equal((await x.api('POST', `/perfil/${anaId}/comentarios`, { uid: 'cli_dos', body: { texto: 'a'.repeat(301) } })).s, 400);
  r = await x.api('POST', `/perfil/${anaId}/comentarios`, { uid: 'cli_dos', body: { texto: 'Muy buena atención', estrellas: 5 } }); assert.equal(r.s, 200, r.error);
  const cp = await x.api('GET', `/perfil/${anaId}/comentarios`, { uid: null }); assert.equal(cp.comentarios.length, 1); assert.equal(cp.comentarios[0].texto, 'Muy buena atención');
  assert.equal((await x.api('GET', `/perfil/${anaId}`, { uid: null })).comentarios, 1);
  assert.ok((await x.api('GET', '/notificaciones', { uid: 'cli_ana' })).notificaciones.some(z => z.accion === 'comentario_perfil'));
  assert.equal((await x.api('DELETE', '/perfil/comentarios/' + r.comentario.id, { uid: 'cli_ana' })).s, 200);
  assert.equal((await x.api('GET', `/perfil/${anaId}/comentarios`, { uid: null })).comentarios.length, 0);
  r = await x.api('POST', '/cuenta/uso', { uid: 'cli_dos', body: { uso: 'vendedor' } }); assert.equal(r.uso, 'vendedor');
  assert.equal((await x.api('GET', '/cuenta', { uid: 'cli_dos' })).cuenta.uso, 'vendedor');
  assert.equal((await x.api('POST', '/cuenta/uso', { uid: 'cli_dos', body: { uso: 'x' } })).s, 400);
  await x.api('POST', '/publicaciones', { uid: 'cli_dos', body: { texto: 'Busco zapatillas talle 40' } });
  const exp = await x.api('POST', '/publicaciones', { uid: 'cli_dos', body: { tipo: 'experiencia', texto: 'Así vendí 30 velas en una semana' } }); assert.equal(exp.publicacion.tipo, 'experiencia');
  const soloVenta = (await x.api('GET', '/inicio?ver=cliente', { uid: 'cli_dos' })).publicaciones;
  assert.ok(soloVenta.length && soloVenta.every(p => p.tipo !== 'cliente' && p.tipo !== 'experiencia'));
  const soloConsultas = (await x.api('GET', '/inicio?ver=vendedor', { uid: 'cli_dos' })).publicaciones;
  assert.ok(soloConsultas.length && soloConsultas.every(p => p.tipo === 'cliente'));
  const feed = (await x.api('GET', '/inicio?zona=recientes&km=pais', { uid: 'cli_dos' })).publicaciones; assert.ok(feed.some(p => p.tipo === 'experiencia'));
  const ciudad = await x.api('GET', '/inicio?zona=recientes&km=ciudad', { uid: 'cli_dos' }); assert.equal(ciudad.s, 200, ciudad.error);
  assert.ok(ciudad.publicaciones.some(p => p.id === exp.publicacion.id));
  const rk = await x.api('GET', '/ranking?km=pais', { uid: null }); assert.equal(rk.s, 200, rk.error);
  assert.ok(rk.ranking.length > 0 && rk.ranking.every(z => z.perfil.id && z.publicaciones >= 1));
  for (let i = 1; i < rk.ranking.length; i++) assert.ok(rk.ranking[i - 1].puntos >= rk.ranking[i].puntos);
});
test('cantidad disponible: la última unidad no se vende dos veces y un pedido rechazado devuelve las unidades', async () => {
  const x = armar(); await conCliente(x); await conCliente(x, 'cli_dos'); await conCliente(x, 'cli_tres');
  const r = await x.api('POST', '/publicaciones', { uid: 'cli_ana', body: { tipo: 'venta', titulo: 'Única', texto: 'x', productos: [propio({ variantes: null })], disponible: { modo: 'cantidad', cantidad: 1 } } });
  assert.equal(r.s, 200, r.error); const pid = r.publicacion.propios[0].pid;
  const [a, b] = await Promise.all(['cli_dos', 'cli_tres'].map(uid => x.api('POST', '/consultar', { uid, body: { publicacion: r.publicacion.id, items: [{ pid }] } })));
  assert.deepEqual([a.s, b.s].sort(), [200, 409], JSON.stringify([a.error, b.error]));
  assert.equal((await x.bd.leer('publicaciones/' + r.publicacion.id)).quedan, 0);
  const v = await x.api('POST', '/publicaciones', { uid: 'ven_lucia', body: { como: 'vendedor', tipo: 'productos', tienda: 'calzados', productos: [{ cat: 'calzados', id: 1 }], texto: 'x', disponible: { modo: 'cantidad', cantidad: 2 } } });
  assert.equal(v.s, 200, v.error);
  const real = x.deps.registrarPedido;
  x.deps.registrarPedido = async () => ({ ok: false, error: 'El precio no coincide' });
  assert.equal((await x.api('POST', '/comprar', { uid: 'cli_ana', body: compra({ publicacion: v.publicacion.id }) })).s, 409);
  assert.equal((await x.bd.leer('publicaciones/' + v.publicacion.id)).quedan, 2);
  x.deps.registrarPedido = real;
  const ok = await x.api('POST', '/comprar', { uid: 'cli_ana', body: compra({ publicacion: v.publicacion.id }) }); assert.equal(ok.s, 200, ok.error);
  assert.equal((await x.bd.leer('publicaciones/' + v.publicacion.id)).quedan, 1);
});
test('sexo solo en Wayshop, foto de Revende Ways al día y estadísticas del panel solo para el dueño', async () => {
  const x = armar(); await conCliente(x); await conCliente(x, 'cli_dos');
  const lu = await x.api('POST', '/cuenta', { uid: 'ven_lucia', body: alta }); assert.equal(lu.s, 200, lu.error); assert.equal(lu.cuenta.sexo, 'Mujer');
  const antesRW = JSON.stringify(await x.bd.leer('usuarios/ven_lucia'));
  let r = await x.api('PATCH', '/cuenta', { uid: 'ven_lucia', body: { sexo: 'Hombre' } }); assert.equal(r.s, 200, r.error); assert.equal(r.cuenta.sexo, 'Hombre');
  assert.equal((await x.bd.leer('usuarioswayshop/ven_lucia')).sexo, 'Hombre');
  assert.equal(JSON.stringify(await x.bd.leer('usuarios/ven_lucia')), antesRW, 'Revende Ways no se toca');
  assert.equal((await x.api('GET', '/perfil/vdemolucia01/tienda/calzados', { uid: null })).sexo, 'Hombre');
  assert.equal((await x.api('PATCH', '/cuenta', { uid: 'cli_ana', body: { sexo: 'Otro' } })).cuenta.sexo, '');
  const idLu = lu.cuenta.perfilId;
  await x.bd.guardar('usuarios/ven_lucia', { fotoPerfil: 'https://img.ejemplo.com/nueva.jpg' });
  assert.notEqual((await x.api('GET', `/perfiles/fotos?ids=${idLu}`, { uid: null })).fotos[idLu], 'https://img.ejemplo.com/nueva.jpg');
  const otra = crearApp(x.deps), pedir = async ruta => (await otra.atender(new Request('https://red.prueba/api' + ruta))).json();
  assert.equal((await pedir(`/perfiles/fotos?ids=${idLu}`)).fotos[idLu], 'https://img.ejemplo.com/nueva.jpg');
  assert.equal((await x.bd.leer('perfilesPublicos/' + idLu)).foto, 'https://img.ejemplo.com/nueva.jpg');
  assert.equal(JSON.parse(antesRW).fotoPerfil, undefined);
  const p = await venta(x, 'cli_ana', { variantes: null });
  for (const uid of ['cli_dos', 'cli_dos']) assert.equal((await x.api('POST', '/consultar', { uid, body: { publicacion: p.id, items: [{ pid: p.propios[0].pid, cantidad: 2 }] } })).s, 200);
  await x.api('POST', `/publicaciones/${p.id}/megusta`, { uid: 'cli_dos' });
  const e = await x.api('GET', '/panel/estadisticas?dias=7', { uid: 'cli_ana' }); assert.equal(e.s, 200, e.error);
  assert.equal(e.ventas.compras, 2); assert.equal(e.ventas.unidades, 4); assert.equal(e.ventas.monto, 60000); assert.equal(e.ventas.compradores, 1); assert.equal(e.ventas.nuevos, 1); assert.equal(e.ventas.recurrentes, 1);
  assert.equal(e.ventas.porDia.length, 7); assert.equal(e.ventas.top[0].unidades, 4);
  assert.equal(e.interacciones.meGusta.total, 1); assert.equal(e.revende.disponible, false);
  const rw = await x.api('GET', '/panel/estadisticas?dias=30', { uid: 'ven_lucia' }); assert.equal(rw.s, 200, rw.error);
  assert.equal(rw.revende.disponible, true); assert.equal(rw.revende.porAprobar, 1); assert.equal(rw.revende.clientes.total, 5); assert.ok(rw.revende.clientes.recurrentes >= 3);
  assert.equal(rw.revende.tienda.facturacion, 1086000); assert.equal(rw.revende.tienda.masVendidos.length, 5);
  assert.ok(!JSON.stringify(rw).match(/ganancia|precioCosto|telefono|direccion/i), 'sin ganancias ni datos de contacto');
  assert.match(rw.revende.clientes.top[0].nombre, /^\S+ [A-ZÁÉÍÓÚ]\.$/);
  assert.equal((await x.api('GET', '/panel/estadisticas', { uid: null })).s, 401);
});
test('calificaciones con estrellas, me gusta de comentarios, quién dio me gusta, pedidos por WhatsApp y orden de tiendas', async () => {
  const x = armar(); await conCliente(x); await conCliente(x, 'cli_dos'); await conCliente(x, 'cli_tres');
  const p = await venta(x, 'cli_ana', { variantes: null }), ana = p.autor.id;
  assert.equal((await x.api('POST', `/perfil/${ana}/comentarios`, { uid: 'cli_dos', body: { texto: 'Genial' } })).s, 400);
  assert.equal((await x.api('POST', `/perfil/${ana}/comentarios`, { uid: 'cli_dos', body: { texto: 'Genial', estrellas: 6 } })).s, 400);
  assert.equal((await x.api('POST', `/perfil/${ana}/comentarios`, { uid: 'cli_ana', body: { texto: 'Yo', estrellas: 5 } })).s, 400);
  const c1 = (await x.api('POST', `/perfil/${ana}/comentarios`, { uid: 'cli_dos', body: { texto: 'Genial', estrellas: 4 } })).comentario;
  await x.api('POST', `/perfil/${ana}/comentarios`, { uid: 'cli_tres', body: { texto: 'Muy bien', estrellas: 2 } });
  let l = await x.api('GET', `/perfil/${ana}/comentarios`, { uid: 'cli_dos' });
  assert.equal(l.cantidad, 2); assert.equal(l.promedio, 3); assert.equal(l.yaCalifique, true);
  const upd = await x.api('POST', `/perfil/${ana}/comentarios`, { uid: 'cli_dos', body: { texto: 'Mejor todavía', estrellas: 5 } });
  assert.equal(upd.actualizada, true); assert.equal(upd.comentario.id, c1.id);
  l = await x.api('GET', `/perfil/${ana}/comentarios`, { uid: null }); assert.equal(l.cantidad, 2); assert.equal(l.promedio, 3.5); assert.equal(l.comentarios.length, 2);
  const rsp = await x.api('POST', `/perfil/${ana}/comentarios`, { uid: 'cli_ana', body: { texto: '¡Gracias!', responde: c1.id } }); assert.equal(rsp.s, 200, rsp.error);
  assert.equal(rsp.comentario.estrellas, 0); assert.equal(rsp.comentario.responde, c1.id);
  assert.equal((await x.api('GET', `/perfil/${ana}/comentarios`, { uid: null })).cantidad, 2);
  const mg = await x.api('POST', `/perfil/comentarios/${c1.id}/megusta`, { uid: 'cli_tres' }); assert.equal(mg.meGusta, true); assert.equal(mg.total, 1);
  assert.equal((await x.api('GET', `/perfil/${ana}/comentarios`, { uid: 'cli_tres' })).comentarios.find(z => z.id === c1.id).meGustaMio, true);
  assert.equal((await x.api('DELETE', `/perfil/comentarios/${c1.id}`, { uid: 'cli_ana' })).s, 200);
  l = await x.api('GET', `/perfil/${ana}/comentarios`, { uid: null }); assert.equal(l.cantidad, 1); assert.equal(l.promedio, 2);
  for (const uid of ['cli_dos', 'cli_tres']) await x.api('POST', `/publicaciones/${p.id}/megusta`, { uid });
  const pub = (await x.api('GET', '/publicacion/' + p.id, { uid: null })).publicacion; assert.equal(pub.ultimosMG.length, 2); assert.equal(pub.ultimosMG[0].nombre.length > 0, true);
  const q1 = await x.api('GET', `/megusta/quienes?pub=${p.id}`, { uid: null }); assert.equal(q1.total, 2); assert.equal(q1.personas.length, 2); assert.equal(q1.siguiente, null);
  await x.api('POST', `/publicaciones/${p.id}/megusta`, { uid: 'cli_tres' });
  assert.equal((await x.api('GET', '/publicacion/' + p.id, { uid: null })).publicacion.ultimosMG.length, 1);
  await x.api('POST', `/perfil/${ana}/megusta`, { uid: 'cli_dos', body: { que: 'perfil' } });
  const pr = await x.api('GET', `/perfil/${ana}`, { uid: null }); assert.equal(pr.meGusta.marca, 1);
  assert.equal((await x.api('GET', `/megusta/quienes?obj=${pr.meGusta.perfil.objeto}`, { uid: null })).personas.length, 1);
  assert.equal((await x.api('GET', '/megusta/quienes?obj=../x', { uid: null })).s, 400);
  await x.api('POST', '/perfil/vdemolucia01/megusta', { uid: 'cli_dos', body: { que: 'tienda', tienda: 'calzados' } });
  await x.api('POST', '/perfil/vdemolucia01/megusta', { uid: 'cli_tres', body: { que: 'perfil' } });
  assert.equal((await x.api('GET', '/perfil/vdemolucia01', { uid: null })).meGusta.marca, 2);
  await x.bd.guardar('consultasRed/0000000000001viejo1', { publicacion: p.id, comprador: 'cli_tres', vendedorUid: 'cli_ana', items: [], creadoEn: Date.now() - 864e5 });
  assert.equal((await x.api('POST', '/consultar', { uid: 'cli_dos', body: { publicacion: p.id, items: [{ pid: p.propios[0].pid, cantidad: 2 }] } })).s, 200);
  assert.ok((await x.api('GET', '/notificaciones', { uid: 'cli_ana' })).notificaciones.some(n => n.accion === 'pedido'));
  let ped = (await x.api('GET', '/panel/pedidos', { uid: 'cli_ana' })).pedidos;
  assert.deepEqual(ped.map(z => z.estado).sort(), ['anterior', 'pendiente']);
  const nuevo = ped.find(z => z.estado === 'pendiente'); assert.equal(nuevo.items[0].cantidad, 2); assert.equal(nuevo.total, 30000); assert.ok(nuevo.comprador && nuevo.comprador.nombre);
  assert.equal((await x.api('POST', `/panel/pedidos/${nuevo.id}/aprobar`, { uid: 'cli_dos' })).s, 404);
  assert.equal((await x.api('POST', `/panel/pedidos/${nuevo.id}/aprobar`, { uid: 'cli_ana' })).estado, 'aprobado');
  assert.equal((await x.api('POST', '/panel/pedidos/0000000000001viejo1/aprobar', { uid: 'cli_ana' })).s, 409);
  assert.equal((await x.api('GET', '/panel/pedidos', { uid: 'cli_ana' })).pedidos.find(z => z.id === nuevo.id).estado, 'aprobado');
  assert.equal((await x.api('GET', '/panel/pedidos', { uid: null })).s, 401);
  const e15 = await x.api('GET', '/panel/estadisticas?dias=15', { uid: 'cli_ana' }); assert.equal(e15.dias, 15); assert.equal(e15.ventas.porDia.length, 15); assert.equal(e15.ventas.aprobadasPorDia.reduce((a, b) => a + b, 0), 1);
  assert.equal((await x.api('GET', '/panel/estadisticas?dias=365', { uid: 'cli_ana' })).ventas.porDia.length, 365);
  const lu = await x.api('POST', '/cuenta', { uid: 'ven_lucia', body: alta }); assert.equal(lu.s, 200, lu.error);
  await x.api('POST', '/vendedor/tiendas/visibilidad', { uid: 'ven_lucia', body: { tienda: 'calzados', visible: false } });
  const ts = (await x.api('GET', '/cuenta', { uid: 'ven_lucia' })).tiendas.lista;
  assert.equal(ts[ts.length - 1].id, 'calzados'); assert.equal(ts[ts.length - 1].oculta, true); assert.ok(!ts[0].oculta);
});
test('publicador.js va adentro del Worker y es idéntico al de la carpeta publico', async () => {
  const { readFileSync } = await import('node:fs');
  const emb = (await import('../src/publicador_embebido.js')).default;
  assert.equal(emb, readFileSync(new URL('../publico/publicador.js', import.meta.url), 'utf8'), 'correr "npm run unico" para actualizar src/publicador_embebido.js');
});
test('el Worker (unico/redsocialworker.js, el que se pega en Cloudflare) entrega el publicador en /publicador.js y en /api/publicador.js', async () => {
  const w = (await import('../unico/redsocialworker.js')).default, emb = (await import('../src/publicador_embebido.js')).default;
  for (const ruta of ['/publicador.js', '/api/publicador.js']) {
    const r = await w.fetch(new Request('https://redsocialworker.tuweb.workers.dev' + ruta), {}, {});
    assert.equal(r.status, 200); assert.match(r.headers.get('content-type'), /javascript/); assert.equal(r.headers.get('cross-origin-resource-policy'), 'cross-origin');
    assert.equal(await r.text(), emb);
  }
  const p = await w.fetch(new Request('https://x.dev/api/publicador.js', { method: 'POST' }), {}, {}); assert.equal(p.status, 405);
});
test('buscador: personas (vendedores y clientes) y productos por precio', async () => {
  const x = armar(); await conCliente(x); await conCliente(x, 'cli_dos');
  const p = await venta(x, 'cli_ana', { variantes: null });
  const r = await x.api('GET', '/buscar?q=' + encodeURIComponent(p.autor.nombre), { uid: 'cli_dos' });
  assert.ok(r.personas.some(z => z.id === p.autor.id), 'encuentra clientes por nombre');
  const lu = await x.api('GET', '/buscar?q=lucia', { uid: 'cli_dos' }); assert.ok(lu.personas.some(z => z.id === 'vdemolucia01'));
  const pr = await x.api('GET', '/buscar?q=' + encodeURIComponent('$15.500'), { uid: 'cli_dos' }); assert.equal(pr.s, 200, pr.error);
  assert.ok(pr.publicaciones.some(z => z.id === p.id), 'encuentra por precio cercano');
});
