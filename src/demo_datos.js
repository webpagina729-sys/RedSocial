const dibujo = (emoji, a, b) => 'data:image/svg+xml,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="400" height="400" fill="url(#g)"/><text x="200" y="262" font-size="170" text-anchor="middle">${emoji}</text></svg>`);

const p = (id, nombre, precio, emoji, colores, mas = {}) => {
  const imagen = dibujo(emoji, colores[0], colores[1]);
  return { id, nombre, precio, imagen, imagenes: [imagen, ...(mas.fotos || []).map(c => dibujo(emoji, c[0], c[1]))], caracteristicas: mas.car || [], info: mas.info || '', momento: mas.momento || '',
    ...(mas.talle ? { talle: mas.talle } : {}), ...(mas.talles ? { talles: mas.talles } : {}), ...(mas.colores ? { colores: mas.colores } : {}), ...(mas.variantes ? { variantes: mas.variantes } : {}) };
};
const ROSA = ['#ffe3ec', '#ffc2d6'], CELESTE = ['#e0f0ff', '#b9dcff'], VERDE = ['#e2f7e8', '#bfeccd'], AMARILLO = ['#fff5d6', '#ffe49a'], LILA = ['#efe7ff', '#d6c6ff'], GRIS = ['#f1f3f6', '#d9dfe7'];
const TALLES = ['36', '37', '38', '39', '40', '41', '42', '43'];

export const catalogo = {
  perfumes: [
    p(1, 'Perfume Ámbar Nocturno 100 ml', 35200, '🧴', AMARILLO, { car: ['Aroma amaderado', 'Larga duración', 'Formato 100 ml'], info: 'Fragancia intensa para salidas de noche.', momento: 'Noche / eventos', fotos: [GRIS] }),
    p(2, 'Perfume Jardín Rosa 35 ml', 4250, '🌸', ROSA, { car: ['Aroma floral', 'Formato 35 ml'], momento: 'Uso diario' }),
    p(3, 'Body splash Vainilla 250 ml', 11400, '🫧', LILA, { car: ['Aroma dulce', 'Formato 250 ml'] }),
    p(4, 'ARABE NOCHES DE ORIENTE INTENSE MEN 35ML 0000-110 PERFUME', 4250, '🧴', LILA, { car: ['Aroma árabe', 'Formato 35 ml'] }),
  ],
  calzados: [
    p(1, 'Zapatilla urbana Celeste Nube', 37000, '👟', CELESTE, { talle: TALLES, car: ['Base de goma', 'Estilo urbano'], momento: 'Uso diario', fotos: [GRIS, VERDE] }),
    p(2, 'Zapatilla running Verde Lima', 41000, '👟', VERDE, { talle: TALLES, car: ['Suela liviana', 'Capellada respirable'] }),
  ],
  belleza_maquillaje: [
    p(50000, 'Labial líquido Brillo Cereza', 2850, '💄', ROSA, { variantes: ['#1 Cereza', '#2 Coral', '#3 Nude'], car: ['Larga duración'] }),
    p(50001, 'Paleta de sombras Atardecer', 9360, '🎨', AMARILLO, { car: ['12 tonos'] }),
  ],
  bazar_bazar: [p(60001, 'Termo de acero 1 litro', 18900, '🧉', VERDE, { car: ['Acero inoxidable', 'Mantiene 12 horas'] }), p(60002, 'Set de frascos x3', 8600, '🫙', GRIS, {})],
  bazar_melamina: [p(61001, 'Bandeja de melamina oscura', 7300, '🍽️', GRIS, { car: ['No se rompe'] })],
  jugueteria_juguetes: [p(62001, 'Rompecabezas 120 piezas', 6900, '🧩', AMARILLO, { car: ['Desde 6 años'] })],
  jugueteria_peluches: [p(63001, 'Peluche osito 30 cm', 8400, '🧸', LILA, { car: ['Relleno hipoalergénico'] })],
  libreria: [p(64001, 'Marcadores acrílicos x12', 6600, '🖍️', CELESTE, { car: ['12 colores'] })],
  lenceria: [],
  indumentaria: [p(68001, 'Remera algodón Premium', 16000, '👕', CELESTE, { colores: ['Natural', 'Blanco', 'Negro'], talles: [], car: ['Algodón peinado', 'Moldería de hombre y mujer'] })],
  suplementos: [p(70001, 'Colágeno en polvo 300 g', 15200, '🥤', ROSA, {})],
  electronicos: [p(65000, 'Auriculares inalámbricos', 12800, '🎧', GRIS, { car: ['Bluetooth', 'Estuche de carga'] })],
};
const precios = Object.values(catalogo).flat().map(x => ({ name: x.nombre, price: x.precio }));

const margen = (pct, nombreTienda) => ({ rangos: [{ de: 0, hasta: 20000, porcentaje: pct }, { de: 20001, hasta: 999999, porcentaje: Math.round(pct * 0.75) }], nombreTienda });
const vend = (codigoVendedor, nombre, apellido, ciudad, provincia, tel, mas = {}) => ({ codigoVendedor, nombre, apellido, ciudad, provincia, whatsappRevendedor: tel, email: 'demo@ejemplo.com', configTiendaAll: {}, ...mas });

export const usuarios = {
  ven_lucia: vend('RW-DEMO1', 'Lucía', 'Ferreyra', 'Bahía Blanca', 'Buenos Aires', '2910000001', {
    configTiendaAll: { perfumes: margen(60, 'Aromas de Lucía'), calzados: margen(40, 'Pisadas BB') },
    promocionesTienda: { perfumes: { nombre: 'Semana del perfume', activo: true, rangos: [{ de: 0, hasta: 30000, porcentaje: 15 }] } },
    coloresTiendaPorCat: { perfumes: '#DD5FBB' },
    coloresExtraTienda: { perfumes: { colorFondo: '#FDF2F8', colorContorno: '#DD5FBB', colorNombre: '#1A1A1A', colorPrecio: '#0066FF' } },
    sexo: 'Mujer',
    estadisticas: { totalPedidos: 14, totalProductosVendidos: 22, facturacionTotal: 1086000, ticketPromedio: 77571, ultimaVenta: '20/12/2026 18:40',
      productosMasVendidos: { 'Zapatilla urbana Celeste Nube (T.38)': 6, 'Perfume Jardín Rosa 35 ml': 5, 'Body splash Vainilla 250 ml': 4, 'Zapatilla running Verde Lima (T.40)': 4, 'Perfume Ámbar Nocturno 100 ml': 3 } } }),
  ven_martin: vend('RW-DEMO2', 'Martín', 'Sosa', 'Bahía Blanca', 'Buenos Aires', '2910000002', { configTiendaAll: { calzados: margen(52), bazar: margen(45, 'Casa Sosa') } }),
  ven_carla: vend('RW-DEMO3', 'Carla', 'Medina', 'Punta Alta', 'Buenos Aires', '2932000003', { configTiendaAll: { belleza: margen(70, 'Carla Makeup'), perfumes: margen(48) } }),
  ven_diego: vend('RW-DEMO4', 'Diego', 'Ríos', 'La Plata', 'Buenos Aires', '2210000004', { configTiendaAll: { multishop: margen(55, 'Todo Ríos'), indumentaria: margen(50) } }),
  ven_valeria: vend('RW-DEMO5', 'Valeria', 'Paz', 'Bahía Blanca', 'Buenos Aires', '2910000005', { configTiendaAll: { perfumes: { rangos: [] } } }),
};

const AHORA = Date.now(), HORA = 3600e3;
const idDe = (hace, s) => String(9999999999999 - (AHORA - hace * HORA)).padStart(13, '0') + s;
const lugar = { bb: { ciudad: 'Bahía Blanca', provincia: 'Buenos Aires', ciudadClave: 'bahia blanca|buenos aires', lat: -38.718, lon: -62.266, ciudadOrigen: 'bahia blanca|buenos aires' },
  pa: { ciudad: 'Punta Alta', provincia: 'Buenos Aires', ciudadClave: 'punta alta|buenos aires', lat: -38.88, lon: -62.073, ciudadOrigen: 'punta alta|buenos aires' },
  lp: { ciudad: 'La Plata', provincia: 'Buenos Aires', ciudadClave: 'la plata|buenos aires', lat: -34.921, lon: -57.954, ciudadOrigen: 'la plata|buenos aires' } };
const ficha = (uid, l, suma, cant, genero) => ({ tipo: 'vendedor', uid, nombre: usuarios[uid].nombre, apellido: usuarios[uid].apellido, foto: '', genero, activo: true, estrellasSuma: suma, estrellasCant: cant, creadoEn: AHORA, ...lugar[l] });
const copia = (cat, id, precio, lista = cat) => { const x = catalogo[lista].find(z => z.id === id); return { cat, id, nombre: x.nombre, imagen: x.imagen, imagenes: x.imagenes, caracteristicas: x.caracteristicas, precio, antes: precio }; };
const pub = (autorId, uid, l, tienda, tipo, texto, productos, mas = {}) => ({ autorTipo: 'vendedor', autorId, uid, tienda, tipo, texto, productos, fotos: [], estado: 'activa', denuncias: 0, ciudadClave: lugar[l].ciudadClave, provincia: 'Buenos Aires', ...mas });
const pubs = {
  [idDe(2, 'aaaaaa')]: pub('vdemolucia01', 'ven_lucia', 'bb', 'calzados', 'combo', '¡Llegó el combo de la temporada! Dos pares y ahorrás. Por pedido, coordinamos la entrega en Bahía 💙', [copia('calzados', 1, 48000), copia('calzados', 2, 53000)], { combo: { id: 'combo_demo1', nombre: 'Combo doble zapatilla', precio: 92000 } }),
  [idDe(5, 'bbbbbb')]: { autorTipo: 'cliente', autorId: 'cdemosofia01', uid: 'cli_sofia', tipo: 'cliente', texto: 'Hola! Busco un perfume rico para regalar, que no sea muy fuerte. ¿Alguien de Bahía que tenga?', fotos: [], productos: [], estado: 'activa', denuncias: 0, ciudadClave: lugar.bb.ciudadClave, provincia: 'Buenos Aires' },
  [idDe(9, 'cccccc')]: pub('vdemolucia01', 'ven_lucia', 'bb', 'perfumes', 'promocion', 'Semana del perfume con 15% de descuento 🌸', [copia('perfumes', 2, 5780), copia('perfumes', 4, 5780), copia('perfumes', 3, 15504)], { promocion: { nombre: 'Semana del perfume' } }),
  [idDe(15, 'dddddd')]: pub('vdemomartin1', 'ven_martin', 'bb', 'bazar', 'productos', 'Para el mate de todos los días. Termos y bazar con entrega en el centro.', [copia('bazar_bazar', 60001, 27405), copia('bazar_melamina', 61001, 10585)]),
  [idDe(26, 'eeeeee')]: pub('vdemocarla01', 'ven_carla', 'pa', 'belleza', 'productos', 'Nuevos tonos de labiales. Escribime y te asesoro 💄', [copia('belleza_maquillaje', 50000, 4845), copia('belleza_maquillaje', 50001, 15912)]),
  [idDe(50, 'ffffff')]: pub('vdemodiego01', 'ven_diego', 'lp', 'indumentaria', 'productos', 'Remeras premium, moldería de hombre y de mujer.', [copia('indumentaria', 68001, 24000)]),
};
for (const [k, v] of Object.entries(pubs)) v.creadoEn = 9999999999999 - Number(k.slice(0, 13));

const miembro = (uid, rol = 'miembro') => ({ uid, codigo: usuarios[uid].codigoVendedor, nombre: usuarios[uid].nombre, rol, estado: 'aceptado' });
export const base = {
  ...Object.fromEntries(Object.entries(usuarios).map(([k, v]) => ['usuarios/' + k, v])),
  'usuarios/ven_lucia/combos/combo_demo1': { id: 'combo_demo1', nombre: 'Combo doble zapatilla', categoria: 'calzados', activo: true, precioFinal: 92000, inversion: 78000, ganancia: 14000, productos: [{ id: 1, nombre: 'Zapatilla urbana Celeste Nube' }, { id: 2, nombre: 'Zapatilla running Verde Lima' }] },
  'usuarios/ven_lucia/combos/combo_demo2': { id: 'combo_demo2', nombre: 'Dúo floral', categoria: 'perfumes', activo: true, precioFinal: 21000, productos: [{ id: 2, nombre: 'Perfume Jardín Rosa 35 ml' }, { id: 3, nombre: 'Body splash Vainilla 250 ml' }] },
  'configuracionGlobal/stockGlobal': { belleza_maquillaje: { 50001: false } },
  'configuracionGlobal/variantesGlobal': {}, 'configuracionGlobal/preciosVariantesGlobal': {},
  'vinculosRed/ven_lucia': { vendedor: 'vdemolucia01' }, 'vinculosRed/ven_martin': { vendedor: 'vdemomartin1' }, 'vinculosRed/ven_carla': { vendedor: 'vdemocarla01' }, 'vinculosRed/ven_diego': { vendedor: 'vdemodiego01' }, 'vinculosRed/ven_valeria': { vendedor: 'vdemovaleria' },
  'perfilesPublicos/vdemolucia01': ficha('ven_lucia', 'bb', 43, 9, 'vendedora'), 'perfilesPublicos/vdemomartin1': ficha('ven_martin', 'bb', 18, 4, 'vendedor'),
  'perfilesPublicos/vdemocarla01': ficha('ven_carla', 'pa', 24, 5, 'vendedora'), 'perfilesPublicos/vdemodiego01': ficha('ven_diego', 'lp', 0, 0, 'vendedor'), 'perfilesPublicos/vdemovaleria': { ...ficha('ven_valeria', 'bb', 0, 0, 'vendedora'), activo: false },
  'perfilesPublicos/cdemosofia01': { tipo: 'cliente', uid: 'cli_sofia', nombre: 'Sofía', apellido: 'Luna', foto: '', activo: true, ...lugar.bb },
  ...Object.fromEntries([['Sofía', 'Luna', 4, 312000, 30], ['Pablo', 'Ríos', 2, 148000, 200], ['Marina', 'Gómez', 1, 51040, 50], ['Julieta', 'Paz', 1, 48100, 400], ['Tomás', 'Vera', 3, 226000, 120]]
    .map(([nombre, apellido, totalPedidos, totalGastado, hace], i) => [`usuarios/ven_lucia/clientes/29100000${i}`, { nombre, apellido, totalPedidos, totalGastado, ultimoPedido: new Date(AHORA - hace * HORA).toLocaleDateString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' }) + ' 12:00' }])),
  'usuarios/ven_lucia/pedidos/demo_p1': { estado: 'pendiente', total: 48100, nombre: 'Julieta', apellido: 'Paz' }, 'usuarios/ven_lucia/pedidos/demo_p2': { estado: 'aprobado', total: 51040, nombre: 'Marina', apellido: 'Gómez' },
  ['calificaciones/' + idDe(70, 'gggggg')]: { vendedorPerfil: 'vdemolucia01', clienteNombre: 'Sofía L.', estrellas: 5, comentario: 'Súper atenta, llegó todo perfecto.', creadoEn: AHORA - 70 * HORA },
  ['calificaciones/' + idDe(120, 'hhhhhh')]: { vendedorPerfil: 'vdemolucia01', clienteNombre: 'Pablo R.', estrellas: 4, comentario: 'Muy buena calidad.', creadoEn: AHORA - 120 * HORA },
  'sociedades/SOC-1': { nombreSociedad: 'Pasos del Sur', ciudad: 'bahía blanca', ciudadLabel: 'Bahía Blanca', categoria: 'calzados', estado: 'abierta', creadoEn: AHORA - 90 * HORA, miembros: [miembro('ven_lucia', 'creador'), miembro('ven_martin')], repartoPorMiembro: [{ cliente: 'dato privado' }] },
  'sociedades/SOC-2': { nombreSociedad: 'Aromas Unidos', ciudad: 'bahía blanca', ciudadLabel: 'Bahía Blanca', categoria: 'perfumes', estado: 'pagada', creadoEn: AHORA - 200 * HORA, miembros: [miembro('ven_lucia', 'creador'), miembro('ven_valeria'), miembro('ven_carla')] },
  ...Object.fromEntries(Object.entries(pubs).map(([k, v]) => ['publicaciones/' + k, v])),
};

const LOCALIDADES = [['Bahía Blanca', 'Buenos Aires', -38.718, -62.266], ['Punta Alta', 'Buenos Aires', -38.88, -62.073], ['La Plata', 'Buenos Aires', -34.921, -57.954], ['Mar del Plata', 'Buenos Aires', -38.005, -57.542], ['Monte Hermoso', 'Buenos Aires', -38.987, -61.295],
  ['Córdoba', 'Córdoba', -31.42, -64.188], ['Villa Carlos Paz', 'Córdoba', -31.424, -64.498], ['Rosario', 'Santa Fe', -32.947, -60.64], ['Santa Fe', 'Santa Fe', -31.633, -60.7], ['Mendoza', 'Mendoza', -32.889, -68.845], ['Neuquén', 'Neuquén', -38.952, -68.059], ['Viedma', 'Río Negro', -40.813, -62.996],
  ['San Miguel de Tucumán', 'Tucumán', -26.808, -65.217], ['Posadas', 'Misiones', -27.367, -55.896], ['Salta', 'Salta', -24.782, -65.412]];
const plano = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function dependenciasDemo(bd, env = {}) {
  return {
    bd, env: { DEMO: true, ...env },
    verificarToken: async t => (t.startsWith('demo:') ? { uid: t.slice(5), email: t.slice(5) + '@ejemplo.com' } : null),
    catalogoBase: async () => catalogo,
    catalogoVivo: async () => ({ catalogos: Object.fromEntries(Object.entries(catalogo).map(([k, v]) => [k, v.map(x => x.id)])), agregados: {}, precios, ocultas: [], extras: [], nombres: {} }),
    async registrarPedido(x) {
      const uid = Object.keys(usuarios).find(u => usuarios[u].codigoVendedor === x.codigoVendedor), pedidoId = Date.now() + '-demo' + Math.random().toString(36).slice(2, 6);
      if (!uid) return { ok: false, error: 'Vendedor no encontrado' };
      await bd.guardar(`usuarios/${uid}/pedidos/${pedidoId}`, { ...x, estado: 'pendiente' });
      return { ok: true, pedidoId, numeroPedidoCliente: String(1000000 + Math.floor(Math.random() * 9e5)) };
    },
    registrarLegales: async () => {},
    buscarDireccion: async (dir, ciudad) => (ciudad === 'Bahía Blanca' ? { lat: -38.718 + (dir.length % 7) / 100, lon: -62.266 - (dir.length % 5) / 100 } : null),
    buscarLocalidades: async (prov, nom) => LOCALIDADES.filter(l => plano(l[0]).includes(plano(nom)) && (!prov || plano(l[1]) === plano(prov))).map(l => ({ nombre: l[0], provincia: l[1], lat: l[2], lon: l[3] })),
    fotos: null,
  };
}
