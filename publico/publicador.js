// ═══════════════════════════════════════════════════════════════
// PUBLICADOR DE VENDEDORES
// ---------------------------------------------------------------
// Ventana para publicar combos, promociones y productos en la red social.
// La usa perfil.html con UNA línea. En redsocial.html solo entran clientes.
//
//   <script src="https://redsocialworker.tuweb.workers.dev/publicador.js" charset="utf-8"
//     data-api="https://redsocialworker.tuweb.workers.dev" data-lugar="#CONTENEDOR" defer></script>
//
// Después de guardar datos, foto, márgenes o combos:  window.RWPublicador?.sincronizar()
//
// En perfil.html usa la sesión de Firebase que ya está abierta en esa página.
// No depende de ningún otro archivo ni modifica estilos de la página.
// ═══════════════════════════════════════════════════════════════
(() => {
  const guion = document.currentScript, origen = (guion && guion.dataset.api) || (guion && guion.src ? new URL(guion.src).origin : '');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pesos = n => '$' + Math.round(n || 0).toLocaleString('es-AR');
  const img = u => (/^(https:\/\/|data:image\/)/.test(u || '') ? esc(u) : '');
  const CSS = `
  .rwp{border:0;padding:0;margin:auto auto 0;width:min(560px,100vw);max-width:none;max-height:92dvh;border-radius:16px 16px 0 0;background:#fff;color:#1a1a1a;font:15px/1.5 'DM Sans',system-ui,sans-serif;overflow:hidden}
  .rwp[open]{display:flex;flex-direction:column}.rwp::backdrop{background:rgb(0 0 0/.55)}@media(min-width:760px){.rwp{margin:auto;border-radius:16px;max-height:88dvh}}
  .rwp *{box-sizing:border-box;margin:0}.rwp button,.rwp input,.rwp select,.rwp textarea{font:inherit;color:inherit}.rwp button{cursor:pointer;border:0;background:none}
  .rwp header{display:flex;align-items:center;justify-content:space-between;padding:12px 12px 12px 18px;border-bottom:1px solid #e5e5e5}.rwp h2{font-size:17px;font-weight:800}.rwp .x{width:40px;height:40px;border-radius:50%;font-size:22px;line-height:1}.rwp .x:hover{background:#f3f4f6}
  .rwp .c{padding:16px 18px;overflow:auto;display:grid;gap:15px;grid-template-columns:minmax(0,1fr)}.rwp footer{padding:12px 18px calc(12px + env(safe-area-inset-bottom));border-top:1px solid #e5e5e5}
  .rwp label>b,.rwp .r{display:block;font-size:14px;font-weight:600;margin-bottom:5px}.rwp select,.rwp input[type=search],.rwp textarea{width:100%;min-height:46px;padding:10px 13px;border:1.5px solid #e5e5e5;border-radius:8px;background:#fff;font-size:16px}.rwp textarea{min-height:84px;resize:vertical}
  .rwp :focus-visible{outline:3px solid #7fb1ff;outline-offset:1px}.rwp .seg{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;background:#f3f4f6;border-radius:8px;padding:4px}.rwp .seg button{min-height:40px;border-radius:6px;font-weight:700;font-size:14px;color:#666}.rwp .seg [aria-pressed=true]{background:#06f;color:#fff}
  .rwp .l{display:grid;gap:7px;max-height:290px;overflow:auto;padding:2px}.rwp .l label{display:flex;align-items:center;gap:11px;border:1.5px solid #e5e5e5;border-radius:8px;padding:8px 11px;cursor:pointer}.rwp .l label:has(:checked){border-color:#06f;background:#f0f4ff}.rwp .l img{width:46px;height:46px;border-radius:8px;object-fit:cover;background:#f3f4f6;flex:none}.rwp .l span{flex:1;min-width:0;font-size:14px;line-height:1.3}.rwp .l small{color:#666}.rwp .l small>b{color:#06f}.rwp .l span{text-wrap:balance;overflow-wrap:anywhere}.rwp .l input{width:19px;height:19px;accent-color:#06f;flex:none}
  .rwp .p{width:100%;min-height:46px;border-radius:8px;background:#06f;color:#fff;font-weight:700}.rwp .p:disabled{opacity:.55;cursor:not-allowed}.rwp .e{background:#fdecec;color:#971720;border-radius:8px;padding:10px 13px;font-weight:600;font-size:14px}.rwp .n{background:#f3f4f6;border-radius:8px;padding:10px 13px;font-size:13.5px;color:#666}.rwp [hidden]{display:none!important}
  .rwp .ubb{color:#0052cc;font-weight:700;text-decoration:underline;padding:2px 4px}
  .rwp .mia{border:1px solid #e5e5e5;border-radius:10px;padding:12px 14px;display:grid;gap:6px}.rwp .mia small{color:#666}.rwp .mia p{font-size:14px;white-space:pre-line;overflow-wrap:anywhere}.rwp .bs{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px}.rwp .bs button{min-height:36px;padding:0 13px;border-radius:6px;background:#f3f4f6;font-weight:700;font-size:14px}.rwp .bs .rojo{background:#dc2626;color:#fff}
  .rwp-lanzar.claro{background:#f3f4f6;color:#1a1a1a}
  .rwp-lanzar{display:flex;align-items:center;justify-content:center;width:100%;min-height:46px;margin:0 0 14px;border:0;border-radius:8px;background:#06f;color:#fff;font:700 15px 'DM Sans',system-ui,sans-serif;cursor:pointer}`;
  function estilos() { if (document.getElementById('rwp-css')) return; const s = document.createElement('style'); s.id = 'rwp-css'; s.textContent = CSS; document.head.append(s); }

  async function abrir({ pedir, alPublicar = () => {} }) {
    estilos();
    const d = document.createElement('dialog'); d.className = 'rwp'; d.setAttribute('aria-label', 'Crear publicación');
    const $ = s => d.querySelector(s);
    const est = { tipo: 'productos', tienda: '', elegidos: new Map(), combo: '', op: null, turno: 0 };
    d.innerHTML = '<header><h2>Crear publicación</h2><button class="x" type="button" aria-label="Cerrar">×</button></header><div class="c"><p class="n">Buscando tus tiendas...</p></div>';
    document.body.append(d); d.addEventListener('close', () => d.remove()); d.showModal(); $('.x').onclick = () => d.close();
    const mal = t => { const e = $('.e'); if (e) { e.textContent = t; e.hidden = !t; if (t) e.scrollIntoView({ block: 'nearest' }); } };
    try { est.op = await pedir('GET', '/vendedor/opciones'); } catch (e) { $('.c').innerHTML = `<p class="e">${esc(e.message)}</p>`; return; }
    const activas = est.op.tiendas.filter(t => t.activa);
    if (!activas.length || est.op.sinWhatsapp) {
      $('.c').innerHTML = `<p class="n"><b>${est.op.sinWhatsapp ? 'Falta tu WhatsApp.' : 'Todavía no tenés márgenes configurados.'}</b><br>${est.op.sinWhatsapp ? 'Cargalo en "Mi tienda" de Revende Ways para recibir pedidos.' : 'Entrá a "Mi tienda" en Revende Ways, configurá tus márgenes de ganancia y volvé a publicar.'}</p>`; return;
    }
    const genero = est.op.perfil.genero || '';
    $('.c').innerHTML = `<div class="e" role="alert" hidden></div>
      <div class="seg" role="group" aria-label="Qué querés publicar">${[['combo', 'Combo'], ['promocion', 'Promoción'], ['productos', 'Productos']].map(([k, n]) => `<button type="button" data-tipo="${k}">${n}</button>`).join('')}</div>
      <label class="zt"><b>Tienda</b><select></select></label><div class="zona"></div>
      <label><b>Texto de la publicación</b><textarea maxlength="800" placeholder="Contá qué ofrecés y cómo coordinás la entrega"></textarea></label>
      <p class="n">Aparece en el inicio de la red y en tu perfil, con los precios de tu tienda. Si cambiás un margen o se termina el stock, se actualiza sola.</p>
      <div class="ub"><span class="r">Tu ubicación para "Vendedor más cercano"</span><p class="n"><span class="ubt"></span> <button type="button" class="ubb"></button></p></div>
      ${genero ? '' : '<div><span class="r">En los avisos, ¿cómo te nombramos?</span><div class="seg gen" role="group"><button type="button" data-g="vendedora">La vendedora</button><button type="button" data-g="vendedor">El vendedor</button></div></div>'}`;
    d.insertAdjacentHTML('beforeend', '<footer><button class="p" type="button">Publicar</button></footer>');

    // Por defecto se usa el domicilio de su perfil. Puede usar la del teléfono, guardada de forma aproximada.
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
      z.innerHTML = '<span class="r">Elegí hasta 10 productos <span class="cuantos"></span></span><input type="search" placeholder="Buscar producto" aria-label="Buscar producto" style="margin-bottom:8px"><div class="l"><p class="n">Cargando...</p></div>';
      let t; z.querySelector('input').oninput = e => { clearTimeout(t); t = setTimeout(() => productos(e.target.value), 250); };
      productos();
    }
    d.addEventListener('click', e => {
      const b = e.target.closest('[data-tipo]'); if (b) { est.tipo = b.dataset.tipo; dibujar(); }
      const g = e.target.closest('[data-g]'); if (g) { est.genero = g.dataset.g; d.querySelectorAll('[data-g]').forEach(x => x.setAttribute('aria-pressed', x === g)); }
    });
    d.addEventListener('change', e => {
      const i = e.target;
      if (i.matches('.zt select')) { est.tienda = i.value; est.elegidos.clear(); $('.cuantos').textContent = ''; productos(); }
      if (i.type === 'radio') est.combo = i.value;
      if (i.type === 'checkbox') {
        if (i.checked && est.elegidos.size >= 10) { i.checked = false; return mal('Podés elegir hasta 10 productos.'); }
        if (i.checked) est.elegidos.set(i.value, $('.l').datos.get(i.value)); else est.elegidos.delete(i.value);
        $('.cuantos').textContent = est.elegidos.size ? `(${est.elegidos.size})` : '';
      }
    });
    $('.p').onclick = async e => {
      const b = e.currentTarget; mal('');
      if (est.tipo === 'combo' && !est.combo) return mal('Elegí un combo.');
      if (est.tipo !== 'combo' && !est.elegidos.size) return mal('Elegí al menos un producto.');
      if (!genero && !est.genero) return mal('Elegí cómo te nombramos en los avisos.');
      b.disabled = true; b.textContent = 'Publicando...';
      try {
        if (est.genero) await pedir('POST', '/vendedor/perfil', { genero: est.genero });
        const combo = est.op.combos.find(c => c.id === est.combo);
        const r = await pedir('POST', '/publicaciones', { como: 'vendedor', tipo: est.tipo, texto: $('textarea').value, tienda: combo ? combo.tienda : est.tienda, comboId: est.combo || undefined, productos: [...est.elegidos.values()] });
        d.close(); alPublicar(r.publicacion);
      } catch (x) { mal(x.message); b.disabled = false; b.textContent = 'Publicar'; }
    };
    est.tipo = est.op.combos.length ? 'combo' : 'productos'; est.tienda = activas[0].id; dibujar();
  }
  // ── Mis publicaciones: editar el texto, pausar o eliminar ──
  async function misPublicaciones({ pedir }) {
    estilos();
    const d = document.createElement('dialog'); d.className = 'rwp'; d.setAttribute('aria-label', 'Mis publicaciones');
    d.innerHTML = '<header><h2>Mis publicaciones</h2><button class="x" type="button" aria-label="Cerrar">×</button></header><div class="c"><p class="n">Cargando...</p></div>';
    document.body.append(d); d.addEventListener('close', () => d.remove()); d.showModal(); d.querySelector('.x').onclick = () => d.close();
    const c = d.querySelector('.c'); let l = [];
    const ver = (error = '') => {
      c.innerHTML = (error ? `<p class="e">${esc(error)}</p>` : '') + (l.map(p => `<div class="mia" data-id="${esc(p.id)}"><b>${esc(p.combo ? p.combo.nombre : p.promocion ? p.promocion.nombre : p.productos.map(x => x.nombre).join(', ') || 'Publicación')}</b><small>${p.tipo === 'combo' ? 'Combo' : p.tipo === 'promocion' ? 'Promoción' : 'Productos'} · ${p.estado === 'activa' ? 'Visible' : p.estado === 'pausada' ? 'Pausada' : 'En revisión'}</small>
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

  // ── Uso automático dentro de perfil.html ─────────────────────
  const lugar = guion && guion.dataset.lugar;
  if (!lugar) return;
  const colocar = () => {
    const donde = document.querySelector(lugar); if (!donde) return;
    estilos();
    const b = document.createElement('button'); b.type = 'button'; b.className = 'rwp-lanzar'; b.textContent = 'Publicar en la red social';
    const m = document.createElement('button'); m.type = 'button'; m.className = 'rwp-lanzar claro'; m.textContent = 'Mis publicaciones';
    // Usa la sesión de Firebase que ya está abierta en perfil.html.
    const sesion = callado => {
      if (window.RW_PRUEBA) return window.RW_PRUEBA;
      const u = window.firebase && firebase.auth && firebase.auth().currentUser;
      if (!u && callado) return null;
      if (!u) { alert('Para publicar, iniciá sesión con tu correo o con Google en Revende Ways.'); return null; }
      return async (metodo, ruta, datos) => {
        let r, j;
        try { r = await fetch(origen + '/api' + ruta, { method: metodo, headers: { Authorization: 'Bearer ' + await u.getIdToken(), ...(datos ? { 'Content-Type': 'application/json' } : {}) }, body: datos ? JSON.stringify(datos) : undefined }); j = await r.json(); } catch (_) { throw new Error('No pudimos conectarnos. Probá de nuevo.'); }
        if (!j.ok) throw new Error(j.error); return j;
      };
    };
    b.onclick = () => { const pedir = sesion(); if (pedir) abrir({ pedir, alPublicar() { b.textContent = '¡Publicado! Publicar otra vez'; } }); };
    m.onclick = () => { const pedir = sesion(); if (pedir) misPublicaciones({ pedir }); };
    donde.prepend(b, m);
    // Lleva a la red lo último guardado en perfil.html. Nunca interrumpe la página: si falla, devuelve null.
    window.RWPublicador.sincronizar = async () => { const pedir = sesion(true); if (!pedir) return null; try { return await pedir('POST', '/vendedor/sincronizar'); } catch (_) { return null; } };
    // Además, una vez al abrir la página con la sesión iniciada.
    if (window.RW_PRUEBA) window.RWPublicador.sincronizar();
    else if (window.firebase && firebase.auth) try { const soltar = firebase.auth().onAuthStateChanged(u => { if (u) { soltar(); window.RWPublicador.sincronizar(); } }); } catch (_) {}
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', colocar); else colocar();
})();
