(() => {
  const guion = document.currentScript, origen = (guion && guion.dataset.api) || (guion && guion.src ? new URL(guion.src).origin : '');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pesos = n => '$' + Math.round(n || 0).toLocaleString('es-AR');
  const img = u => (/^(https:\/\/|data:image\/)/.test(u || '') ? esc(u) : /^\/fotos\/[\w./-]+$/.test(u || '') ? esc(origen + u) : '');
  const CSS = `
  .rwp{border:0;padding:0;margin:auto auto 0;width:min(560px,100vw);max-width:none;max-height:92dvh;border-radius:16px 16px 0 0;background:#fff;color:#1a1a1a;font:15px/1.5 'DM Sans',system-ui,sans-serif;overflow:hidden}
  .rwp[open]{display:flex;flex-direction:column}.rwp::backdrop{background:rgb(0 0 0/.55)}@media(min-width:760px){.rwp{margin:auto;border-radius:16px;max-height:88dvh}}
  .rwp *{box-sizing:border-box;margin:0}.rwp button,.rwp input,.rwp select,.rwp textarea{font:inherit;color:inherit}.rwp button{cursor:pointer;border:0;background:none}
  .rwp header{display:flex;align-items:center;justify-content:space-between;padding:12px 12px 12px 18px;border-bottom:1px solid #e5e5e5}.rwp h2{font-size:17px;font-weight:800}.rwp .x{width:40px;height:40px;border-radius:50%;font-size:22px;line-height:1}.rwp .x:hover{background:#f3f4f6}
  .rwp .c{padding:16px 18px;overflow:auto;display:grid;gap:15px;grid-template-columns:minmax(0,1fr)}.rwp footer{padding:12px 18px calc(12px + env(safe-area-inset-bottom));border-top:1px solid #e5e5e5}
  .rwp label>b,.rwp .r{display:block;font-size:14px;font-weight:600;margin-bottom:5px}.rwp select,.rwp input[type=search],.rwp input[type=email],.rwp input[type=password],.rwp input[type=text],.rwp input[type=number],.rwp textarea{width:100%;min-height:46px;padding:10px 13px;border:1.5px solid #e5e5e5;border-radius:8px;background:#fff;font-size:16px}.rwp textarea{min-height:84px;resize:vertical}
  .rwp :focus-visible{outline:3px solid #7fb1ff;outline-offset:1px}.rwp .seg{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;background:#f3f4f6;border-radius:8px;padding:4px}.rwp .seg button{min-height:40px;border-radius:6px;font-weight:700;font-size:14px;color:#666}.rwp .seg [aria-pressed=true]{background:#06f;color:#fff}
  .rwp .l{display:grid;gap:7px;max-height:290px;overflow:auto;padding:2px}.rwp .l label{display:flex;align-items:center;gap:11px;border:1.5px solid #e5e5e5;border-radius:8px;padding:8px 11px;cursor:pointer}.rwp .l label:has(:checked){border-color:#06f;background:#f0f4ff}.rwp .l img{width:46px;height:46px;border-radius:8px;object-fit:cover;background:#f3f4f6;flex:none}.rwp .l span{flex:1;min-width:0;font-size:14px;line-height:1.3}.rwp .l small{color:#666}.rwp .l small>b{color:#06f}.rwp .l span{text-wrap:balance;overflow-wrap:anywhere}.rwp .l input{width:19px;height:19px;accent-color:#06f;flex:none}
  .rwp .p{width:100%;min-height:46px;border-radius:8px;background:#06f;color:#fff;font-weight:700}.rwp .p:disabled{opacity:.55;cursor:not-allowed}.rwp .e{background:#fdecec;color:#971720;border-radius:8px;padding:10px 13px;font-weight:600;font-size:14px}.rwp .n{background:#f3f4f6;border-radius:8px;padding:10px 13px;font-size:13.5px;color:#666}.rwp [hidden]{display:none!important}
  .rwp .ubb{color:#0052cc;font-weight:700;text-decoration:underline;padding:2px 4px}
  .rwp .mia{border:1px solid #e5e5e5;border-radius:10px;padding:12px 14px;display:grid;gap:6px}.rwp .mia small{color:#666}.rwp .mia p{font-size:14px;white-space:pre-line;overflow-wrap:anywhere}.rwp .bs{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px}.rwp .bs button{min-height:36px;padding:0 13px;border-radius:6px;background:#f3f4f6;font-weight:700;font-size:14px}.rwp .bs .rojo{background:#dc2626;color:#fff}
  .rwp-lanzar.claro{background:#f3f4f6;color:#1a1a1a}.rwp .p.cl{background:#fff;color:#0052cc;box-shadow:inset 0 0 0 1.5px #06f}.rwp .fts{display:flex;flex-wrap:wrap;gap:8px}.rwp .ft{position:relative}.rwp .ft img{width:78px;height:78px;object-fit:cover;border-radius:10px;display:block}.rwp .ft button{position:absolute;top:3px;right:3px;width:24px;height:24px;border-radius:50%;background:rgb(0 0 0/.62);color:#fff}
  .rwp .ag{display:flex;gap:8px}.rwp .ag input{flex:1;min-width:0}.rwp .ab{min-height:46px;padding:0 14px;border-radius:8px;background:#f3f4f6;font-weight:700}.rwp .chs{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px}.rwp .ch{display:inline-flex;align-items:center;gap:4px;padding:4px 6px 4px 11px;border-radius:999px;background:#dceaff;color:#0052cc;font-size:13.5px;font-weight:600}.rwp .ch button{width:22px;height:22px;border-radius:50%;color:#0052cc}
  .rwp .dos{display:grid;grid-template-columns:1fr 1fr;gap:10px}.rwp-lanzar:disabled{opacity:.7;cursor:wait}.rwp label[hidden]{display:none}
  .rwp-caja{background:#fff;border-radius:12px;padding:14px 16px;box-shadow:0 1px 3px rgba(0,0,0,.08);margin:0 0 14px;font-family:'DM Sans',system-ui,sans-serif;color:#1a1a1a}
  .rwp-caja *{box-sizing:border-box}.rwp-caja .t{font-size:13px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#666;margin:0 0 10px;display:flex;align-items:center;gap:5px}.rwp-caja .t .w{color:#0066ff}.rwp-caja .t .s{color:#00a650}.rwp-caja .t span{text-transform:none;letter-spacing:-.01em;font-size:14px}
  .rwp-caja .fl{display:flex;gap:8px;align-items:center}.rwp-caja .in{flex:1;min-width:0;min-height:40px;padding:9px 12px;border:1px solid #e5e5e5;border-radius:8px;font:14px 'DM Sans',system-ui,sans-serif;color:#666;background:#f9fafb;text-align:left;cursor:text;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rwp-caja .in:hover{border-color:#0066ff}
  .rwp-caja .pb{flex:none;min-height:40px;padding:0 16px;border:0;border-radius:8px;background:#0066ff;color:#fff;font:700 14px 'DM Sans',system-ui,sans-serif;cursor:pointer}.rwp-caja .pb:hover{background:#0052cc}.rwp-caja .pb:disabled{opacity:.7;cursor:wait}
  .rwp-caja .mp{display:block;margin:8px 0 0 auto;padding:2px 0;border:0;background:none;color:#0052cc;font:700 12.5px 'DM Sans',system-ui,sans-serif;text-decoration:underline;cursor:pointer}
  .rwp .selp{display:grid;gap:6px}.rwp .selp .it{display:flex;align-items:center;gap:10px;border:1.5px solid #06f;background:#f0f4ff;border-radius:8px;padding:6px 8px}.rwp .selp img{width:40px;height:40px;border-radius:6px;object-fit:cover;flex:none;background:#f3f4f6}.rwp .selp span{flex:1;min-width:0;font-size:13.5px;line-height:1.3;overflow-wrap:anywhere}.rwp .selp small{color:#06f;font-weight:700}.rwp .selp button{width:28px;height:28px;border-radius:50%;color:#666;font-size:18px;flex:none}
  .rwp .cnt{color:#06f}
  .rwp-lanzar{display:flex;align-items:center;justify-content:center;width:100%;min-height:46px;margin:0 0 14px;border:0;border-radius:8px;background:#06f;color:#fff;font:700 15px 'DM Sans',system-ui,sans-serif;cursor:pointer}`;
  function estilos() { if (document.getElementById('rwp-css')) return; const s = document.createElement('style'); s.id = 'rwp-css'; s.textContent = CSS; document.head.append(s); }

  async function achicar(archivo) {
    if (!/^image\//.test(archivo.type)) throw new Error('Elegí una imagen');
    let m; try { m = await createImageBitmap(archivo); } catch (_) { throw new Error('No pudimos leer esa imagen. Probá con JPG o PNG.'); }
    const k = Math.min(1, 1280 / Math.max(m.width, m.height)), c = document.createElement('canvas');
    c.width = Math.round(m.width * k); c.height = Math.round(m.height * k);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(m, 0, 0, c.width, c.height);
    return new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.82));
  }
  function productoPropio(d, pedir, alPublicar) {
    const $ = s => d.querySelector(s), est = { fotos: [], carac: [], vt: '', vops: [] }, VT = { talles: 'Talles', colores: 'Colores', tamanos: 'Tamaños' };
    d.querySelector('h2').textContent = 'Vender un producto';
    $('.c').innerHTML = `<div class="e" role="alert" hidden></div>
      <div><span class="r">Imágenes *</span><div class="fts"></div><label class="p cl" style="display:flex;align-items:center;justify-content:center;margin-top:8px;cursor:pointer">Agregar imagen<input type="file" accept="image/*" multiple hidden class="fi"></label></div>
      <label><b>Título *</b><input type="text" maxlength="140" class="nom" placeholder="Por ejemplo: Remera de algodón estampada"></label>
      <label><b>Descripción</b><textarea maxlength="1500" class="des" placeholder="Material, medidas, cómo entregás"></textarea></label>
      <div><span class="r">Características</span><div class="ag"><input type="text" maxlength="120" class="ci" placeholder="Por ejemplo: 100% algodón"><button type="button" class="ab" data-ag="c">Agregar</button></div><div class="chs cl1"></div></div>
      <div><span class="r">Variantes</span><div class="seg" role="group">${Object.entries(VT).map(([k, n]) => `<button type="button" data-vt="${k}" aria-pressed="false">${n}</button>`).join('')}</div><div class="ag vb" hidden style="margin-top:8px"><input type="text" maxlength="40" class="vi"><button type="button" class="ab" data-ag="v">Agregar</button></div><div class="chs cl2"></div></div>
      <div class="dos"><label><b>Precio *</b><input type="text" inputmode="numeric" class="pre" placeholder="$"></label><label><b>Precio anterior</b><input type="text" inputmode="numeric" class="ant" placeholder="Opcional"></label></div>
      <button class="p" type="button" data-pub>Publicar</button>`;
    const mal = t => { const e = $('.e'); e.textContent = t; e.hidden = !t; if (t) e.scrollIntoView({ block: 'nearest' }); };
    const fotos = () => { $('.fts').innerHTML = est.fotos.length ? est.fotos.map((f, i) => `<span class="ft"><img src="${img(f)}" alt="Imagen ${i + 1}"><button type="button" data-fq="${i}" aria-label="Quitar">×</button></span>`).join('') : '<small style="color:#666">Hasta 4 imágenes. La primera es la portada.</small>'; };
    const chips = (sel, l, k) => { $(sel).innerHTML = l.map((x, i) => `<span class="ch">${esc(x)}<button type="button" data-${k}="${i}" aria-label="Quitar">×</button></span>`).join(''); };
    $('.fi').onchange = async e => { mal(''); for (const a of [...e.target.files].slice(0, Math.max(0, 4 - est.fotos.length))) { try { const blob = await achicar(a); est.fotos.push(window.RW_PRUEBA ? await new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(blob); }) : (await pedir('POST', '/fotos?perfil=vendedor', blob)).url); fotos(); } catch (x) { mal(x.message); } } e.target.value = ''; };
    const sumar = (inp, l, max, dib) => { const v = inp.value.trim(); if (v && !l.includes(v) && l.length < max) l.push(v); inp.value = ''; dib(); inp.focus(); };
    d.querySelector('.c').addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.fq !== undefined) { est.fotos.splice(+b.dataset.fq, 1); fotos(); }
      if (b.dataset.cq !== undefined) { est.carac.splice(+b.dataset.cq, 1); chips('.cl1', est.carac, 'cq'); }
      if (b.dataset.vq !== undefined) { est.vops.splice(+b.dataset.vq, 1); chips('.cl2', est.vops, 'vq'); }
      if (b.dataset.ag === 'c') sumar($('.ci'), est.carac, 12, () => chips('.cl1', est.carac, 'cq'));
      if (b.dataset.ag === 'v') sumar($('.vi'), est.vops, 30, () => chips('.cl2', est.vops, 'vq'));
      if (b.dataset.vt) { est.vt = est.vt === b.dataset.vt ? '' : b.dataset.vt; if (!est.vt) est.vops = []; d.querySelectorAll('[data-vt]').forEach(x => x.setAttribute('aria-pressed', x.dataset.vt === est.vt)); $('.vb').hidden = !est.vt; $('.vi').placeholder = est.vt === 'talles' ? 'Por ejemplo: M o 40' : est.vt === 'colores' ? 'Por ejemplo: Negro' : 'Por ejemplo: 500 ml'; chips('.cl2', est.vops, 'vq'); }
      if (b.dataset.pub !== undefined) {
        mal(''); const monto = s => Math.round(Number(String(s).replace(/[^\d]/g, '')) || 0);
        const x = { nombre: $('.nom').value.trim(), descripcion: $('.des').value.trim(), caracteristicas: est.carac, variantes: est.vt && est.vops.length ? { tipo: est.vt, opciones: est.vops } : null, precio: monto($('.pre').value), antes: monto($('.ant').value), fotos: est.fotos };
        if (!x.fotos.length) return mal('Agregá al menos una imagen del producto.');
        if (x.nombre.length < 2) return mal('Escribí el título del producto.');
        if (!x.precio) return mal('Poné el precio.');
        b.disabled = true; b.textContent = 'Publicando...';
        try { await pedir('POST', '/publicaciones', { como: 'vendedor', tipo: 'venta', titulo: x.nombre, productos: [x] }); d.close(); alPublicar(); }
        catch (y) { b.disabled = false; b.textContent = 'Publicar'; mal(y.message); }
      }
    });
    d.querySelector('.ci').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); sumar($('.ci'), est.carac, 12, () => chips('.cl1', est.carac, 'cq')); } };
    d.querySelector('.vi').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); sumar($('.vi'), est.vops, 30, () => chips('.cl2', est.vops, 'vq')); } };
    fotos();
  }
  async function abrir({ pedir, alPublicar = () => {}, texto = '' }) {
    estilos();
    const d = document.createElement('dialog'); d.className = 'rwp'; d.setAttribute('aria-label', 'Crear publicación');
    const $ = s => d.querySelector(s);
    const est = { tipo: 'productos', tienda: '', elegidos: new Map(), combo: '', op: null, turno: 0 };
    d.innerHTML = '<header><h2>Crear publicación</h2><button class="x" type="button" aria-label="Cerrar">×</button></header><div class="c"><p class="n">Buscando tus tiendas...</p></div>';
    document.body.append(d); d.addEventListener('close', () => d.remove()); d.showModal(); $('.x').onclick = () => d.close();
    const mal = t => { const e = $('.e'); if (e) { e.textContent = t; e.hidden = !t; if (t) e.scrollIntoView({ block: 'nearest' }); } };
    $('.c').innerHTML = '<p class="n">¿Qué querés publicar?</p><button class="p" type="button" data-q="rw">Productos de Revende Ways</button><button class="p cl" type="button" data-q="propio">Producto propio</button>';
    const cual = await new Promise(ok => { $('.c').onclick = e => { const b = e.target.closest('[data-q]'); if (b) ok(b.dataset.q); }; d.addEventListener('close', () => ok(null)); });
    $('.c').onclick = null;
    if (!cual) return;
    if (cual === 'propio') return productoPropio(d, pedir, alPublicar);
    $('.c').innerHTML = '<p class="n">Buscando tus tiendas...</p>';
    try { est.op = await pedir('GET', '/vendedor/opciones'); } catch (e) { $('.c').innerHTML = `<p class="e">${esc(e.message)}</p>`; return; }
    const activas = est.op.tiendas.filter(t => t.activa);
    if (!activas.length || est.op.sinWhatsapp) {
      $('.c').innerHTML = `<p class="n"><b>${est.op.sinWhatsapp ? 'Falta tu WhatsApp.' : 'Todavía no tenés márgenes configurados.'}</b><br>${est.op.sinWhatsapp ? 'Cargalo en "Mi tienda" de Revende Ways para recibir pedidos.' : 'Entrá a "Mi tienda" en Revende Ways, configurá tus márgenes de ganancia y volvé a publicar.'}</p>`; return;
    }
    const genero = est.op.perfil.genero || '';
    $('.c').innerHTML = `<div class="e" role="alert" hidden></div>
      <div class="seg" role="group" aria-label="Qué querés publicar">${[['combo', 'Combo'], ['promocion', 'Promoción'], ['productos', 'Productos']].map(([k, n]) => `<button type="button" data-tipo="${k}">${n}</button>`).join('')}</div>
      <label><b>Título</b><input type="text" class="tit" maxlength="120" placeholder="Ej.: Zapatillas urbanas, nueva temporada"></label>
      <label><b>Descripción</b><textarea maxlength="800" placeholder="Contá qué ofrecés y cómo coordinás la entrega">${esc(texto)}</textarea></label>
      <label class="zt"><b>Categoría (tienda)</b><select></select></label><div class="zona"></div>
      <p class="n">Aparece en el inicio de la red y en tu perfil, con los precios de tu tienda. Si cambiás un margen o se termina el stock, se actualiza sola.</p>
      <div class="ub"><span class="r">Tu ubicación para "Vendedor más cercano"</span><p class="n"><span class="ubt"></span> <button type="button" class="ubb"></button></p></div>
      ${genero ? '' : '<div><span class="r">En los avisos, ¿cómo te nombramos?</span><div class="seg gen" role="group"><button type="button" data-g="vendedora">La vendedora</button><button type="button" data-g="vendedor">El vendedor</button></div></div>'}`;
    d.insertAdjacentHTML('beforeend', '<footer><button class="p" type="button">Publicar</button></footer>');

    const ubicar = t => { $('.ubt').textContent = t === 'telefono' ? 'Usamos la ubicación de tu teléfono (aproximada).' : 'Usamos el domicilio de tu perfil.'; $('.ubb').textContent = t === 'telefono' ? 'Usar mi domicilio' : 'Usar la de mi teléfono'; $('.ubb').dataset.t = t; $('.ubb').disabled = false; };
    ubicar(est.op.ubicacion);
    $('.ubb').onclick = async e => {
      const b = e.currentTarget; b.disabled = true; mal('');
      try {
        let ubicacion = null;
        if (b.dataset.t !== 'telefono') ubicacion = await new Promise((ok, no) => (navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => ok({ lat: p.coords.latitude, lon: p.coords.longitude }), () => no(new Error('No pudimos leer tu ubicación. Permitila en el navegador y probá de nuevo.')), { timeout: 10000 }) : no(new Error('Este navegador no comparte la ubicación.'))));
        ubicar((await pedir('POST', '/vendedor/perfil', { ubicacion })).ubicacion);
      } catch (x) { mal(x.message); b.disabled = false; }
    };
    const fila = (tipo, valor, marcado, foto, titulo, sub) => `<label><input type="${tipo}" name="rwp" value="${esc(valor)}" ${marcado ? 'checked' : ''}>${foto ? `<img src="${img(foto)}" alt="" loading="lazy">` : ''}<span>${esc(titulo)}<br><small>${sub}</small></span></label>`;
    async function productos(q = '') {
      const yo = ++est.turno, caja = $('.l');
      try {
        const r = await pedir('GET', `/vendedor/productos?tienda=${encodeURIComponent(est.tienda)}&promo=${est.tipo === 'promocion' ? 1 : 0}&q=${encodeURIComponent(q)}`);
        if (yo !== est.turno || !caja.isConnected) return;
        caja.innerHTML = r.productos.map(p => { const k = p.cat + ':' + p.id; return fila('checkbox', k, est.elegidos.has(k), p.imagen, p.nombre, (p.pct ? `<s>${pesos(p.antes)}</s> ` : '') + `<b>${pesos(p.precio)}</b>` + (p.pct ? ` · ${p.pct}% menos` : '')); }).join('') || '<p class="n">No encontramos productos disponibles.</p>';
        caja.datos = new Map(r.productos.map(p => [p.cat + ':' + p.id, { cat: p.cat, id: p.id }]));
      } catch (e) { mal(e.message); }
    }
    function dibujar() {
      d.querySelectorAll('[data-tipo]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tipo === est.tipo));
      est.elegidos.clear(); est.combo = ''; mal('');
      const z = $('.zona'), sel = $('.zt select');
      $('.zt').hidden = est.tipo === 'combo';
      if (est.tipo === 'combo') {
        const l = est.op.combos.filter(c => activas.some(t => t.id === c.tienda));
        z.innerHTML = l.length ? `<span class="r">Elegí un combo</span><div class="l">${l.map(c => fila('radio', c.id, false, '', c.nombre, `<b>${pesos(c.precio)}</b> · ${esc(c.productos.join(' + '))}`)).join('')}</div>` : '<p class="n">No tenés combos activos. Crealos en "Mis tiendas guardadas" de Revende Ways.</p>';
        return;
      }
      const l = est.tipo === 'promocion' ? activas.filter(t => t.promocion) : activas;
      if (!l.length) { $('.zt').hidden = true; z.innerHTML = '<p class="n">No tenés promociones activas. Crealas en "Mis tiendas guardadas" de Revende Ways.</p>'; return; }
      sel.innerHTML = l.map(t => `<option value="${esc(t.id)}">${esc(t.nombre)}${t.nombre !== t.categoria ? ' · ' + esc(t.categoria) : ''}${est.tipo === 'promocion' ? ' · ' + esc(t.promocion) : ''}</option>`).join('');
      if (l.some(t => t.id === est.tienda)) sel.value = est.tienda; est.tienda = sel.value;
      if (est.tipo === 'productos') { z.innerHTML = '<span class="r">Productos <span class="cuantos"></span></span><div class="selp"></div><button class="p cl elegir" type="button" style="margin-top:8px">Elegir productos</button><p class="n" style="margin-top:8px">Hasta 4 productos de la misma tienda. Precio, variantes, características y fotos se completan solos.</p>'; pintarElegidos(); return; }
      z.innerHTML = '<span class="r">Elegí hasta 10 productos <span class="cuantos"></span></span><input type="search" placeholder="Buscar producto" aria-label="Buscar producto" style="margin-bottom:8px"><div class="l"><p class="n">Cargando...</p></div>';
      let t; z.querySelector('input').oninput = e => { clearTimeout(t); t = setTimeout(() => productos(e.target.value), 250); };
      productos();
    }
    const MAX_P = 4, cache = new Map();
    const sinTilde = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    function pintarElegidos() {
      const c = $('.selp'); if (!c) return;
      c.innerHTML = [...est.elegidos.entries()].map(([k, p]) => `<div class="it">${p.imagen ? `<img src="${img(p.imagen)}" alt="">` : ''}<span>${esc(p.nombre)}<br><small>${pesos(p.precio)}</small></span><button type="button" data-quitar="${esc(k)}" aria-label="Quitar ${esc(p.nombre)}">×</button></div>`).join('');
      $('.cuantos').textContent = `(${est.elegidos.size}/${MAX_P})`;
      const b = $('.elegir'); if (b) b.textContent = est.elegidos.size ? 'Cambiar productos' : 'Elegir productos';
    }
    async function todosDeTienda(tienda) {
      if (cache.has(tienda)) return cache.get(tienda);
      const l = []; let desde = 0;
      for (let i = 0; i < 15 && desde != null; i++) { const r = await pedir('GET', `/vendedor/productos?tienda=${encodeURIComponent(tienda)}&promo=0&desde=${desde}`); l.push(...r.productos); desde = r.siguiente; }
      l.forEach(p => { p.palabras = sinTilde([p.nombre, ...(p.caracteristicas || [])].join(' ')).split(/[^a-z0-9ñ]+/).filter(Boolean); });
      cache.set(tienda, l); return l;
    }
    async function elegirProductos() {
      const m = document.createElement('dialog'); m.className = 'rwp'; m.setAttribute('aria-label', 'Elegir productos');
      const marcados = new Map(est.elegidos);
      m.innerHTML = `<header><h2>Elegir productos <span class="cnt"></span></h2><button class="x" type="button" aria-label="Cerrar">×</button></header><div class="c"><input type="search" placeholder="Buscar producto" aria-label="Buscar producto" autocomplete="off"><div class="e" role="alert" hidden></div><div class="l"><p class="n">Cargando productos...</p></div></div><footer><button class="p ok" type="button">Listo</button></footer>`;
      document.body.append(m); m.addEventListener('close', () => m.remove()); m.showModal();
      const q2 = s => m.querySelector(s), lista = q2('.l'), err = t2 => { q2('.e').textContent = t2; q2('.e').hidden = !t2; };
      q2('.x').onclick = () => m.close();
      const cnt = () => { q2('.cnt').textContent = `(${marcados.size}/${MAX_P})`; };
      let todos = [];
      const pintar = () => {
        const ts = sinTilde(q2('input').value.trim()).split(/\s+/).filter(Boolean);
        const v = ts.length ? todos.filter(p => ts.every(x => p.palabras.some(w => w.startsWith(x)))) : todos;
        lista.innerHTML = v.slice(0, 120).map(p => { const k = p.cat + ':' + p.id; return fila('checkbox', k, marcados.has(k), p.imagen, p.nombre, (p.pct ? `<s>${pesos(p.antes)}</s> ` : '') + `<b>${pesos(p.precio)}</b>`); }).join('') || '<p class="n">No encontramos productos con ese nombre.</p>';
      };
      try { todos = await todosDeTienda(est.tienda); } catch (x) { lista.innerHTML = `<p class="e">${esc(x.message)}</p>`; return; }
      if (!m.isConnected) return;
      q2('input').oninput = pintar;
      m.addEventListener('change', e => {
        const i = e.target; if (i.type !== 'checkbox') return; err('');
        if (i.checked && marcados.size >= MAX_P) { i.checked = false; return err(`Podés elegir hasta ${MAX_P} productos.`); }
        const p = todos.find(x => x.cat + ':' + x.id === i.value);
        if (i.checked && p) marcados.set(i.value, p); else marcados.delete(i.value);
        cnt();
      });
      q2('.ok').onclick = () => { est.elegidos = marcados; pintarElegidos(); mal(''); m.close(); };
      cnt(); pintar(); q2('input').focus();
    }
    d.addEventListener('click', e => {
      const b = e.target.closest('[data-tipo]'); if (b) { est.tipo = b.dataset.tipo; dibujar(); }
      if (e.target.closest('.elegir')) { elegirProductos(); return; }
      const qx = e.target.closest('[data-quitar]'); if (qx) { est.elegidos.delete(qx.dataset.quitar); pintarElegidos(); return; }
      const g = e.target.closest('[data-g]'); if (g) { est.genero = g.dataset.g; d.querySelectorAll('[data-g]').forEach(x => x.setAttribute('aria-pressed', x === g)); }
    });
    d.addEventListener('change', e => {
      const i = e.target;
      if (i.matches('.zt select')) { est.tienda = i.value; est.elegidos.clear(); if (est.tipo === 'productos') pintarElegidos(); else { $('.cuantos').textContent = ''; productos(); } }
      if (i.type === 'radio') est.combo = i.value;
      if (i.type === 'checkbox' && i.closest('.l')) {
        if (i.checked && est.elegidos.size >= 10) { i.checked = false; return mal('Podés elegir hasta 10 productos.'); }
        if (i.checked) est.elegidos.set(i.value, $('.l').datos.get(i.value)); else est.elegidos.delete(i.value);
        $('.cuantos').textContent = est.elegidos.size ? `(${est.elegidos.size})` : '';
      }
    });
    $('footer .p').onclick = async e => {
      const b = e.currentTarget; mal('');
      if (est.tipo === 'combo' && !est.combo) return mal('Elegí un combo.');
      if (est.tipo !== 'combo' && !est.elegidos.size) return mal('Elegí al menos un producto.');
      if (!genero && !est.genero) return mal('Elegí cómo te nombramos en los avisos.');
      b.disabled = true; b.textContent = 'Publicando...';
      try {
        if (est.genero) await pedir('POST', '/vendedor/perfil', { genero: est.genero });
        const combo = est.op.combos.find(c => c.id === est.combo);
        const r = await pedir('POST', '/publicaciones', { como: 'vendedor', tipo: est.tipo, titulo: $('.tit').value.trim(), texto: $('textarea').value, tienda: combo ? combo.tienda : est.tienda, comboId: est.combo || undefined, productos: [...est.elegidos.values()].map(p => ({ cat: p.cat, id: p.id })) });
        d.close(); alPublicar(r.publicacion);
      } catch (x) { mal(x.message); b.disabled = false; b.textContent = 'Publicar'; }
    };
    est.tipo = est.op.combos.length ? 'combo' : 'productos'; est.tienda = activas[0].id; dibujar();
  }
  async function misPublicaciones({ pedir }) {
    estilos();
    const d = document.createElement('dialog'); d.className = 'rwp'; d.setAttribute('aria-label', 'Mis publicaciones');
    d.innerHTML = '<header><h2>Mis publicaciones</h2><button class="x" type="button" aria-label="Cerrar">×</button></header><div class="c"><p class="n">Cargando...</p></div>';
    document.body.append(d); d.addEventListener('close', () => d.remove()); d.showModal(); d.querySelector('.x').onclick = () => d.close();
    const c = d.querySelector('.c'); let l = [];
    const ver = (error = '') => {
      c.innerHTML = (error ? `<p class="e">${esc(error)}</p>` : '') + (l.map(p => `<div class="mia" data-id="${esc(p.id)}"><b>${esc(p.combo ? p.combo.nombre : p.promocion ? p.promocion.nombre : p.titulo || [...(p.productos || []), ...(p.propios || [])].map(x => x.nombre).join(', ') || 'Publicación')}</b><small>${p.tipo === 'combo' ? 'Combo' : p.tipo === 'promocion' ? 'Promoción' : p.tipo === 'venta' ? 'Producto propio' : 'Productos'} · ${p.estado === 'activa' ? 'Visible' : p.estado === 'pausada' ? 'Pausada' : 'En revisión'}</small>
        ${p.editando ? `<textarea maxlength="800">${esc(p.texto)}</textarea><div class="bs"><button type="button" data-a="guardar">Guardar</button><button type="button" data-a="nada">Cancelar</button></div>` : p.borrando ? '<p>¿Eliminarla? Deja de verse en la red y no se puede deshacer.</p><div class="bs"><button type="button" data-a="borrar" class="rojo">Eliminar</button><button type="button" data-a="nada">Cancelar</button></div>'
          : `${p.texto ? `<p>${esc(p.texto)}</p>` : ''}<div class="bs"><button type="button" data-a="editar">Editar texto</button>${p.estado === 'revision' ? '' : `<button type="button" data-a="pausa">${p.estado === 'pausada' ? 'Volver a mostrar' : 'Pausar'}</button>`}<button type="button" data-a="preguntar">Eliminar</button></div>`}</div>`).join('') || '<p class="n">Todavía no publicaste nada en la red social.</p>');
    };
    c.onclick = async e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const caja = b.closest('[data-id]'), p = l.find(x => x.id === caja.dataset.id), a = b.dataset.a; let error = '';
      if (a === 'editar' || a === 'preguntar' || a === 'nada') { p.editando = a === 'editar'; p.borrando = a === 'preguntar'; return ver(); }
      b.disabled = true;
      try {
        if (a === 'borrar') { await pedir('DELETE', '/publicaciones/' + p.id); l = l.filter(x => x !== p); }
        else { const r = await pedir('PATCH', '/publicaciones/' + p.id, a === 'pausa' ? { pausada: p.estado !== 'pausada' } : { texto: caja.querySelector('textarea').value }); p.texto = r.publicacion.texto; p.estado = r.publicacion.estado; p.editando = false; }
      } catch (x) { error = x.message; }
      ver(error);
    };
    try { const { perfil } = await pedir('GET', '/vendedor/opciones'); let sig = 0; do { const r = await pedir('GET', `/perfil/${perfil.id}/publicaciones?desde=${sig}`); l.push(...r.publicaciones); sig = r.siguiente; } while (sig && l.length < 200); ver(); } catch (e) { ver(e.message); }
  }
  window.RWPublicador = { abrir, misPublicaciones, sincronizar: async () => null };

  const DATOS = (guion && guion.dataset.datos) || 'https://datosderevendedor.tuweb.workers.dev';
  const usuarioFirebase = () => { try { return window.firebase && firebase.auth && firebase.apps && firebase.apps.length ? firebase.auth().currentUser : null; } catch (_) { return null; } };
  const leerLocal = k => { try { return localStorage.getItem(k) || ''; } catch (_) { return ''; } };
  const codigoLocal = () => leerLocal('codigoVendedorLocal') || leerLocal('codigoRevendedorValidado');
  async function conClave(clave) {
    const codigo = codigoLocal();
    if (!codigo) throw new Error('No encontramos tu código de revendedor en este navegador. Entrá con tu correo y contraseña.');
    let r, j;
    try { r = await fetch(DATOS + '/api/login-seguridad', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ codigo, password: clave }) }); j = await r.json(); } catch (_) { throw new Error('No pudimos conectarnos. Revisá tu conexión y probá de nuevo.'); }
    if (!r.ok || !j || !j.success || !j.customToken) throw new Error((j && j.error) || 'Contraseña incorrecta.');
    await firebase.auth().signInWithCustomToken(j.customToken);
    try { sessionStorage.setItem('rwClaveSeguridadSesion', clave); } catch (_) {}
    return usuarioFirebase();
  }
  async function entrarSolo() {
    let guardada = ''; try { guardada = sessionStorage.getItem('rwClaveSeguridadSesion') || ''; } catch (_) {}
    if (!guardada || !codigoLocal() || !window.firebase) return null;
    try { return await conClave(guardada); } catch (_) { return null; }
  }
  function pedirIngreso() {
    if (!window.firebase || !firebase.auth) { alert('No pudimos abrir tu sesión. Recargá la página e intentá de nuevo.'); return Promise.resolve(null); }
    estilos();
    return new Promise(listo => {
      const d = document.createElement('dialog'); d.className = 'rwp'; d.setAttribute('aria-label', 'Confirmá que sos vos');
      const $ = s => d.querySelector(s); let modo = codigoLocal() ? 'clave' : 'correo', usuario = null;
      d.innerHTML = `<header><h2>Confirmá que sos vos</h2><button class="x" type="button" aria-label="Cerrar">×</button></header>
        <form class="c" novalidate><p class="n">Para publicar en Wayshop necesitamos confirmar tu identidad una sola vez en este navegador.</p>
        <div class="seg" role="group" aria-label="Cómo querés entrar"><button type="button" data-m="clave">Clave de seguridad</button><button type="button" data-m="correo">Correo</button></div>
        <div class="e" role="alert" hidden></div>
        <label class="fc"><b>Correo</b><input type="email" name="correo" autocomplete="username" inputmode="email"></label>
        <label><b class="lc">Contraseña de seguridad</b><input type="password" name="clave" autocomplete="current-password" required></label>
        <small class="ayuda" style="color:#666;font-size:13px"></small>
        <button class="p" type="submit">Continuar</button></form>`;
      document.body.append(d);
      const dibujar = () => {
        d.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === modo));
        $('.fc').hidden = modo !== 'correo'; $('.lc').textContent = modo === 'correo' ? 'Contraseña' : 'Contraseña de seguridad';
        $('.ayuda').textContent = modo === 'correo' ? 'El mismo correo y contraseña con los que entrás a Revende Ways.' : 'La misma que te pide "Ver datos privados" en tu perfil.';
        $('.e').hidden = true; (modo === 'correo' ? $('[name=correo]') : $('[name=clave]')).focus();
      };
      d.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) { modo = b.dataset.m; dibujar(); } });
      $('.x').onclick = () => d.close();
      d.addEventListener('close', () => { d.remove(); listo(usuario); });
      $('form').onsubmit = async e => {
        e.preventDefault(); const boton = $('.p'), clave = $('[name=clave]').value, correo = $('[name=correo]').value.trim();
        if (!clave || (modo === 'correo' && !correo)) { $('.e').textContent = 'Completá los datos para continuar.'; $('.e').hidden = false; return; }
        boton.disabled = true; boton.textContent = 'Verificando...';
        try {
          if (modo === 'correo') { await firebase.auth().signInWithEmailAndPassword(correo, clave); usuario = usuarioFirebase(); } else usuario = await conClave(clave);
          d.close();
        } catch (x) {
          const c = String((x && x.code) || '');
          $('.e').textContent = /wrong-password|invalid-credential|user-not-found|invalid-login/.test(c) ? 'Correo o contraseña incorrectos.' : /too-many/.test(c) ? 'Demasiados intentos. Esperá unos minutos.' : (x && x.message) || 'No pudimos verificarte.';
          $('.e').hidden = false;
        } finally { boton.disabled = false; boton.textContent = 'Continuar'; }
      };
      d.showModal(); dibujar();
    });
  }
  const lugar = guion && guion.dataset.lugar;
  if (!lugar) return;
  const colocar = () => {
    const donde = document.querySelector(lugar); if (!donde) return;
    estilos();
    const caja = document.createElement('section'); caja.className = 'rwp-caja'; caja.setAttribute('aria-label', 'Publicar en Wayshop');
    caja.innerHTML = '<h3 class="t">Publicar en <span><b class="w">Ways</b><b class="s">hop</b></span></h3><div class="fl"><button type="button" class="in">¿Qué querés vender hoy?</button><button type="button" class="pb">Publicar</button></div><button type="button" class="mp">Mis publicaciones</button>';
    const b = caja.querySelector('.pb'), m = caja.querySelector('.mp'), entrada = caja.querySelector('.in');
    const sesion = async callado => {
      if (window.RW_PRUEBA) return window.RW_PRUEBA;
      const u = usuarioFirebase() || (await entrarSolo()) || (callado ? null : await pedirIngreso());
      if (!u) return null;
      return async (metodo, ruta, datos) => {
        let r, j;
        const crudo = datos instanceof Blob;
        try { r = await fetch(origen + '/api' + ruta, { method: metodo, headers: { Authorization: 'Bearer ' + await u.getIdToken(), ...(datos ? { 'Content-Type': crudo ? datos.type : 'application/json' } : {}) }, body: datos ? (crudo ? datos : JSON.stringify(datos)) : undefined }); j = await r.json(); } catch (_) { throw new Error('No pudimos conectarnos. Probá de nuevo.'); }
        if (!j.ok) throw new Error(j.error); return j;
      };
    };
    b.onclick = async () => { b.disabled = true; try { const pedir = await sesion(); if (pedir) abrir({ pedir, alPublicar() { entrada.textContent = '¡Publicado! ¿Publicás otra?'; } }); } finally { b.disabled = false; } };
    entrada.onclick = () => b.click();
    m.onclick = async () => { m.disabled = true; try { const pedir = await sesion(); if (pedir) misPublicaciones({ pedir }); } finally { m.disabled = false; } };
    const meta = [...document.querySelectorAll('.card')].find(c => { const x = c.querySelector('.card-title'); return x && x.textContent.trim() === 'Meta Mensual'; });
    const tabs = document.querySelector('.tabs');
    if (meta && tabs && meta.nextElementSibling === tabs) meta.after(caja); else donde.prepend(caja);
    window.RWPublicador.sincronizar = async () => { const pedir = await sesion(true); if (!pedir) return null; try { return await pedir('POST', '/vendedor/sincronizar'); } catch (_) { return null; } };
    if (window.RW_PRUEBA) window.RWPublicador.sincronizar();
    else if (window.firebase && firebase.auth) try { const soltar = firebase.auth().onAuthStateChanged(u => { if (u) { soltar(); window.RWPublicador.sincronizar(); } }); } catch (_) {}
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', colocar); else colocar();
})();
