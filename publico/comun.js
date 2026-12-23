// Funciones compartidas por registro.html, redsocial.html y moderacion.html
window.RED = (() => {
  const C = window.RED_CONFIG;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pesos = n => '$' + Math.round(Number(n) || 0).toLocaleString('es-AR');
  const imagen = u => (/^(https:\/\/|\/fotos\/|data:image\/)/.test(u || '') ? (u.startsWith('/fotos/') ? (C.demo ? '' : C.api || '') : '') + esc(u) : '');
  function hace(ts) {
    const m = Math.max(0, (Date.now() - ts) / 60000);
    if (m < 1) return 'recién'; if (m < 60) return `hace ${Math.floor(m)} min`; if (m < 1440) return `hace ${Math.floor(m / 60)} h`;
    if (m < 10080) return `hace ${Math.floor(m / 1440)} d`; return new Date(ts).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
  }
  const guardado = {
    leer(k) { try { return JSON.parse(sessionStorage.getItem('red_' + k)); } catch (_) { return null; } },
    poner(k, v) { try { if (v == null) sessionStorage.removeItem('red_' + k); else sessionStorage.setItem('red_' + k, JSON.stringify(v)); } catch (_) {} },
  };
  const ICONOS = {
    inicio: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>', gente: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.600 3.200-5.500 6.500-5.500s5.900 1.900 6.500 5.500M16 5a3.500 3.500 0 0 1 0 6.500M18 14.800c2 .7 3.200 2.500 3.500 5.200"/>',
    tienda: '<path d="M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM10 20v-5h4v5"/>', sociedad: '<circle cx="12" cy="6" r="3"/><circle cx="5" cy="17" r="3"/><circle cx="19" cy="17" r="3"/><path d="M10.500 8.600L6.500 14.400M13.500 8.600l4 5.800M8 17h8"/>',
    pedidos: '<path d="M6 8h12l1 13H5zM9 8V6a3 3 0 0 1 6 0v2"/>', perfil: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4.200 4-6.500 8-6.500s7.200 2.300 8 6.500"/>', buscar: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', persona: '<path d="M12 12.2a4.200 4.200 0 1 0 0-8.400 4.200 4.200 0 0 0 0 8.400zM12 14.200c-5 0-8.600 3-9 8.300V24h18v-1.500c-.4-5.300-4-8.300-9-8.300z"/>', cerrar: '<path d="M6 6l12 12M18 6L6 18"/>', mas: '<circle cx="5" cy="12" r="1.200"/><circle cx="12" cy="12" r="1.200"/><circle cx="19" cy="12" r="1.200"/>', volver: '<path d="M15 5l-7 7 7 7"/>', foto: '<rect x="3" y="5" width="18" height="15" rx="2.500"/><circle cx="12" cy="12.500" r="3.500"/><path d="M8 5l1.500-2h5L16 5"/>', lugar: '<path d="M12 21s-7-6.200-7-11.500a7 7 0 0 1 14 0C19 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>',
  };
  const ico = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONOS[n]}</svg>`;
  const avatar = (p, clase = '') => (imagen(p.foto) ? `<img class="avatar ${clase}" src="${imagen(p.foto)}" alt="" loading="lazy">` : `<span class="avatar ${clase}" aria-hidden="true">${ico('persona')}</span>`);
  const estrellas = (n, cant) => (cant ? `<span class="estrellas" role="img" aria-label="${String(n).replace('.', ',')} de 5 estrellas, ${cant} opiniones"><span class="e">★★★★★<i style="width:${n / 5 * 100}%">★★★★★</i></span>${String(n).replace('.', ',')}<small>(${cant})</small></span>` : '<span class="sub">Sin calificaciones todavía</span>');

  // ── Avisos: siempre en primer plano ──────────────────────────
  // showModal() y showPopover() dibujan en la capa superior del navegador,
  // por encima de cualquier otra cosa, incluso de otro panel abierto.
  function abrirDialogo(clase, html, { alCerrar, etiqueta } = {}) {
    const d = document.createElement('dialog');
    d.className = clase; d.innerHTML = html; if (etiqueta) d.setAttribute('aria-label', etiqueta);
    document.body.append(d);
    d.addEventListener('close', () => { d.remove(); if (!$('dialog[open]')) document.documentElement.style.overflow = ''; if (alCerrar) alCerrar(d.returnValue); });
    d.addEventListener('click', e => { if (e.target === d && e.detail) { const r = d.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) d.close(''); } if (e.target.closest('[data-cerrar]')) d.close(''); });
    document.documentElement.style.overflow = 'hidden';
    d.showModal();
    return d;
  }
  const aviso = (titulo, texto, { aceptar = 'Aceptar', cancelar, peligro, html = '' } = {}) => new Promise(res => {
    const d = abrirDialogo('modal', `<h2>${esc(titulo)}</h2><p>${esc(texto)}</p>${html}<div class="acciones">${cancelar ? `<button class="btn claro" value="">${esc(cancelar)}</button>` : ''}<button class="btn ${peligro ? 'rojo' : 'azul'}" value="si" autofocus>${esc(aceptar)}</button></div>`, { alCerrar: v => res(v === 'si'), etiqueta: titulo });
    $$('.acciones button', d).forEach(b => b.addEventListener('click', () => d.close(b.value)));
  });
  let reloj;
  function toast(t) {
    let x = $('#toast');
    if (!x) { x = document.createElement('div'); x.id = 'toast'; x.setAttribute('role', 'status'); x.popover = 'manual'; document.body.append(x); }
    x.textContent = t; try { x.hidePopover(); } catch (_) {} x.showPopover();
    clearTimeout(reloj); reloj = setTimeout(() => { try { x.hidePopover(); } catch (_) {} }, 3600);
  }

  // ── Servidor ─────────────────────────────────────────────────
  const auth = { usuario: null, listo: null };
  async function api(metodo, ruta, datos, crudo, cabeceras) {
    const headers = { ...(cabeceras || {}) }; let body;
    if (crudo) body = crudo; else if (datos) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(datos); }
    const t = auth.usuario ? await auth.token() : null;
    if (t) headers.Authorization = 'Bearer ' + t;
    let r, j;
    try { r = await (C.demo ? window.RED_DEMO.pedir : fetch)((C.demo ? 'https://demo.local' : C.api) + '/api' + ruta, { method: metodo, headers, body }); j = await r.json(); }
    catch (_) { throw Object.assign(new Error('No pudimos conectarnos. Revisá tu conexión y probá de nuevo.'), { red: true }); }
    if (!r.ok || !j.ok) throw Object.assign(new Error(j.error || 'Tuvimos un problema. Probá de nuevo.'), j, { status: r.status });
    return j;
  }

  // ── Sesión ───────────────────────────────────────────────────
  const cargar = src => new Promise((ok, mal) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => mal(new Error('No se pudo cargar ' + src)); document.head.append(s); });
  const ERRORES = { 'auth/email-already-in-use': 'Ese correo ya tiene una cuenta. Iniciá sesión.', 'auth/invalid-email': 'Revisá el correo electrónico.', 'auth/weak-password': 'La contraseña tiene que tener al menos 8 caracteres.', 'auth/invalid-credential': 'El correo o la contraseña no coinciden.', 'auth/wrong-password': 'El correo o la contraseña no coinciden.', 'auth/user-not-found': 'El correo o la contraseña no coinciden.', 'auth/too-many-requests': 'Demasiados intentos. Esperá unos minutos.', 'auth/popup-closed-by-user': '', 'auth/cancelled-popup-request': '', 'auth/requires-recent-login': 'Por seguridad, cerrá sesión, volvé a entrar y repetí el cambio.', 'auth/network-request-failed': 'No pudimos conectarnos. Revisá tu conexión.', 'auth/popup-blocked': 'El navegador bloqueó la ventana de Google. Habilitala y probá de nuevo.' };
  const claro = async fn => { try { return await fn(); } catch (e) { if (e.code in ERRORES) throw Object.assign(new Error(ERRORES[e.code]), { callar: !ERRORES[e.code] }); throw e; } };
  const enApp = /FBAN|FBAV|Instagram|WhatsApp|; wv\)/i.test(navigator.userAgent);
  async function iniciar() {
    if (C.demo) { await cargar('demo.js'); Object.assign(auth, window.RED_DEMO.auth); await auth.iniciar(); return; }
    const v = 'https://www.gstatic.com/firebasejs/9.23.0/firebase-';
    await cargar(v + 'app-compat.js'); await cargar(v + 'auth-compat.js');
    firebase.initializeApp(C.firebase);
    const fa = firebase.auth(); fa.languageCode = 'es';
    Object.assign(auth, {
      token: () => fa.currentUser.getIdToken(),
      tieneContrasena: () => fa.currentUser.providerData.some(p => p.providerId === 'password'),
      google: () => claro(async () => { if (enApp) throw new Error('Para entrar con Google, abrí esta página en Chrome o Safari (menú ⋮ o •••, "Abrir en el navegador"). También podés usar tu correo.'); const r = await fa.signInWithPopup(new firebase.auth.GoogleAuthProvider()); auth.usuario = r.user; return !!(r.additionalUserInfo && r.additionalUserInfo.isNewUser); }),
      entrar: (m, c) => claro(async () => { auth.usuario = (await fa.signInWithEmailAndPassword(m, c)).user; }),
      registrar: (m, c) => claro(async () => { auth.usuario = (await fa.createUserWithEmailAndPassword(m, c)).user; auth.usuario.sendEmailVerification().catch(() => {}); }),
      recuperar: m => claro(() => fa.sendPasswordResetEmail(m)),
      crearContrasena: c => claro(() => fa.currentUser.linkWithCredential(firebase.auth.EmailAuthProvider.credential(fa.currentUser.email, c))),
      cambiarContrasena: (vieja, nueva) => claro(async () => { await fa.currentUser.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(fa.currentUser.email, vieja)); await fa.currentUser.updatePassword(nueva); }),
      salir: () => fa.signOut(), borrar: () => claro(() => fa.currentUser.delete()),
    });
    auth.usuario = await new Promise(ok => { const q = fa.onAuthStateChanged(u => { q(); ok(u); }); });
  }
  auth.listo = iniciar();

  // ── Fotos: se achican antes de subir (y se pierde la ubicación GPS) ──
  async function subirFoto(archivo, max = 1280, perfil = '') {
    if (!/^image\//.test(archivo.type)) throw new Error('Elegí una imagen');
    let mapa; try { mapa = await createImageBitmap(archivo); } catch (_) { throw new Error('No pudimos leer esa imagen. Probá con JPG o PNG.'); }
    const k = Math.min(1, max / Math.max(mapa.width, mapa.height)), l = document.createElement('canvas');
    l.width = Math.round(mapa.width * k); l.height = Math.round(mapa.height * k);
    const x = l.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, l.width, l.height); x.drawImage(mapa, 0, 0, l.width, l.height);
    if (C.demo) return l.toDataURL('image/jpeg', 0.7);
    const blob = await new Promise(ok => l.toBlob(ok, 'image/jpeg', 0.84));
    return (await api('POST', '/fotos' + (perfil ? '?perfil=' + perfil : ''), null, blob)).url;
  }

  // ── Provincia y ciudad de una lista ──────────────────────────
  const PROVINCIAS = ['Buenos Aires', 'Ciudad Autónoma de Buenos Aires', 'Catamarca', 'Chaco', 'Chubut', 'Córdoba', 'Corrientes', 'Entre Ríos', 'Formosa', 'Jujuy', 'La Pampa', 'La Rioja', 'Mendoza', 'Misiones', 'Neuquén', 'Río Negro', 'Salta', 'San Juan', 'San Luis', 'Santa Cruz', 'Santa Fe', 'Santiago del Estero', 'Tierra del Fuego', 'Tucumán'];
  const DATOS = [['nombre', 'Nombre', 'given-name', 'Juan'], ['apellido', 'Apellido', 'family-name', 'Pérez'], ['whatsapp', 'Teléfono de WhatsApp', 'tel-national', 'Ej: 291 4991124'], ['direccion', 'Dirección principal', 'street-address', 'Calle, número, piso'], ['direccionAlternativa', 'Dirección alternativa', 'off', 'Referencia o segunda opción'], ['codigoPostal', 'Código postal', 'postal-code', 'Ej: 8000']];
  const provinciaLista = p => PROVINCIAS.find(x => x === p) || (/aut[oó]noma/i.test(p || '') ? PROVINCIAS[1] : /fuego/i.test(p || '') ? 'Tierra del Fuego' : p || '');
  function campo(k, valor = '', { obligatorio = true, marcar = true, id = 'f-' } = {}) {
    const ob = obligatorio ? ' <span class="ob" aria-hidden="true">*</span>' : '', req = obligatorio ? 'required' : '', falta = marcar && obligatorio && !valor ? 'falta' : '';
    if (k === 'provincia') { const v = provinciaLista(valor); return `<div class="campo ${falta}"><label for="${id}provincia">Provincia${ob}</label><select id="${id}provincia" name="provincia" ${req}><option value="">Elegí una</option>${PROVINCIAS.concat(v && !PROVINCIAS.includes(v) ? [v] : []).map(p => `<option ${p === v ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select></div>`; }
    if (k === 'ciudad') return `<div class="campo ${falta}"><label for="${id}ciudad">Ciudad${ob}</label><input id="${id}ciudad" name="ciudad" autocomplete="off" placeholder="Escribí y elegí" value="${esc(valor)}" ${req}><div class="sugerencias" hidden></div></div>`;
    const [, nombre, auto, ej] = DATOS.find(d => d[0] === k);
    const v = k === 'whatsapp' ? String(valor || '').replace(/^549/, '') : valor;
    return `<div class="campo ${falta}"><label for="${id}${k}">${nombre}${ob}</label><input id="${id}${k}" name="${k}" autocomplete="${auto}" placeholder="${ej}" value="${esc(v)}" ${k === 'whatsapp' ? 'type="tel" inputmode="tel"' : ''} ${req}></div>`;
  }
  function activarCiudad(raiz) {
    const ent = $('[name=ciudad]', raiz), prov = $('[name=provincia]', raiz), caja = $('.sugerencias', raiz); let espera, turno = 0;
    const cerrar = () => { caja.hidden = true; };
    ent.addEventListener('input', () => {
      clearTimeout(espera); const t = ent.value.trim(); if (t.length < 2) return cerrar();
      espera = setTimeout(async () => {
        const yo = ++turno; let l = [];
        try { l = (await api('GET', `/ciudades?provincia=${encodeURIComponent(prov.value)}&q=${encodeURIComponent(t)}`)).ciudades; } catch (_) {}
        if (yo !== turno) return;
        caja.innerHTML = l.map(c => `<button type="button" data-c="${esc(c.nombre)}" data-p="${esc(provinciaLista(c.provincia))}">${esc(c.nombre)} <small>${esc(c.provincia)}</small></button>`).join(''); caja.hidden = !l.length;
      }, 220);
    });
    caja.addEventListener('mousedown', e => e.preventDefault());
    caja.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; ent.value = b.dataset.c; if (![...prov.options].some(o => o.value === b.dataset.p)) prov.add(new Option(b.dataset.p)); prov.value = b.dataset.p; cerrar(); ent.closest('.campo').classList.remove('mal'); });
    ent.addEventListener('blur', () => setTimeout(() => { if (!caja.contains(document.activeElement)) cerrar(); }, 150));
    ent.addEventListener('keydown', e => { if (e.key === 'ArrowDown' && !caja.hidden) { e.preventDefault(); $('button', caja).focus(); } });
  }
  const leerForm = f => Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]));
  function revisar(form) {
    let primero = null;
    $$('[required]', form).forEach(i => { const mal = i.type === 'checkbox' ? !i.checked : !i.value.trim() || !i.checkValidity(); const c = i.closest('.campo'); if (c) c.classList.toggle('mal', mal); if (mal && !primero) primero = i; });
    if (primero) primero.focus();
    return !primero;
  }
  function bannerDemo() {
    if (!C.demo) return;
    const d = document.createElement('div'); d.className = 'demo'; d.innerHTML = 'Demostración: personas, precios y pedidos inventados. <button type="button">Reiniciar</button>';
    $('button', d).onclick = () => { window.RED_DEMO.reiniciar(); location.href = 'redsocial.html'; }; document.body.prepend(d);
  }
  return { C, $, $$, esc, pesos, imagen, hace, ico, avatar, estrellas, abrirDialogo, aviso, toast, api, auth, subirFoto, campo, activarCiudad, leerForm, revisar, guardado, bannerDemo, enApp };
})();
