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
  .rwp-lanzar.claro{background:#f3f4f6;color:#1a1a1a}.rwp .p.cl{background:#fff;color:#0052cc;box-shadow:inset 0 0 0 1.5px #06f}.rwp .fts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.rwp .fnota{display:block;margin-top:6px;font-size:12px;color:#666}.rwp .fmas{position:relative;aspect-ratio:1;display:grid;place-items:center;border:1.5px dashed #b7c0ca;border-radius:10px;background:#f7f8fa;color:#8a94a3;cursor:pointer;min-width:0;transition:border-color .15s,color .15s,background .15s}.rwp .fmas:hover,.rwp .fmas:focus-within{border-color:#06f;color:#06f;background:#eef4ff}.rwp .fmas:focus-within{outline:2px solid #06f;outline-offset:2px}.rwp .fmas input{position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer}.rwp .fmas.cargando{cursor:progress}.rwp .frueda{width:22px;height:22px;border-radius:50%;border:2.5px solid #cfd6df;border-top-color:#06f;animation:rwpGira .8s linear infinite}@keyframes rwpGira{to{transform:rotate(360deg)}}.rwp .fpo{position:absolute;left:4px;bottom:4px;background:rgb(0 0 0/.62);color:#fff;font-size:10px;font-weight:700;font-style:normal;border-radius:99px;padding:2px 7px;line-height:1.4}.rwp .ft{position:relative;aspect-ratio:1;min-width:0;border-radius:10px;overflow:hidden;background:#f3f4f6}.rwp .ft img{width:100%;height:100%;object-fit:cover;border-radius:10px;display:block}.rwp .ft button{position:absolute;top:3px;right:3px;width:24px;height:24px;border-radius:50%;background:rgb(0 0 0/.62);color:#fff}
  .rwp .ag{display:flex;gap:8px}.rwp .ag input{flex:1;min-width:0}.rwp .ab{min-height:46px;padding:0 14px;border-radius:8px;background:#f3f4f6;font-weight:700}.rwp .chs{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px}.rwp .ch{display:inline-flex;align-items:center;gap:4px;padding:4px 6px 4px 11px;border-radius:999px;background:#dceaff;color:#0052cc;font-size:13.5px;font-weight:600}.rwp .ch button{width:22px;height:22px;border-radius:50%;color:#0052cc}
  .rwp .dos{display:grid;grid-template-columns:1fr 1fr;gap:10px}.rwp-lanzar:disabled{opacity:.7;cursor:wait}.rwp label[hidden]{display:none}
  .rwp-caja{background:#fff;border-radius:12px;padding:14px 16px;box-shadow:0 1px 3px rgba(0,0,0,.08);margin:0 0 14px;font-family:'DM Sans',system-ui,sans-serif;color:#1a1a1a}
  .rwp-caja *{box-sizing:border-box}.rwp-caja .t{font-size:16px;font-weight:800;letter-spacing:-.01em;color:#1a1a1a;margin:0 0 10px;line-height:1.25}.rwp-caja .t .w{color:#0066ff}.rwp-caja .t .s{color:#00a650}
  .rwp-caja .in{display:block;width:100%;min-height:64px;padding:10px 12px;border:1px solid #e5e5e5;border-radius:8px;font:14px 'DM Sans',system-ui,sans-serif;color:#666;background:#f9fafb;text-align:left;cursor:text;white-space:normal;overflow-wrap:anywhere;vertical-align:top}.rwp-caja .in:hover{border-color:#0066ff}
  .rwp-caja .pie{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:10px}.rwp-caja .pb{flex:none;min-height:36px;padding:0 18px;border:0;border-radius:8px;background:#0066ff;color:#fff;font:700 14px 'DM Sans',system-ui,sans-serif;cursor:pointer}.rwp-caja .pb:hover{background:#0052cc}.rwp-caja .pb:disabled{opacity:.7;cursor:wait}
  .rwp-caja .mp{display:inline-block;margin:0;padding:2px 0;border:0;background:none;color:#0052cc;font:700 12.5px 'DM Sans',system-ui,sans-serif;text-decoration:underline;cursor:pointer}
  .rwp .selp{display:grid;gap:6px}.rwp .selp .it{display:flex;align-items:center;gap:10px;border:1.5px solid #06f;background:#f0f4ff;border-radius:8px;padding:6px 8px}.rwp .selp img{width:40px;height:40px;border-radius:6px;object-fit:cover;flex:none;background:#f3f4f6}.rwp .selp span{flex:1;min-width:0;font-size:13.5px;line-height:1.3;overflow-wrap:anywhere}.rwp .selp small{color:#06f;font-weight:700}.rwp .selp button{width:28px;height:28px;border-radius:50%;color:#666;font-size:18px;flex:none}
  .rwp .cnt{color:#06f}
  .rwp input::placeholder,.rwp textarea::placeholder{font-size:var(--ph,14px);color:#8a8f98}
  .rwp .sec{border-top:1px solid #e5e5e5;padding-top:14px}.rwp .cat-sec{border-top:0;padding-top:0}.rwp .st{font-size:14.5px;font-weight:800;margin:0 0 4px}.rwp .sub{font-size:13px;color:#666;line-height:1.4;margin:0 0 10px;text-wrap:balance}
  .rwp .cat-w{position:relative;display:flex;justify-content:flex-start}.rwp .cat-b{display:inline-flex;align-items:center;gap:8px;min-height:38px;max-width:100%;padding:5px 12px;border:1.5px solid #e5e5e5;border-radius:8px;background:#fff;font-size:13.5px;font-weight:700;color:#1a1a1a;text-align:left}.rwp .cat-b:hover,.rwp .cat-b[aria-expanded=true]{border-color:#06f}.rwp .cat-b svg{flex:none;color:#666}.rwp .cat-t{display:flex;flex-direction:column;min-width:0}.rwp .cat-t .nm{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .rwp .etq{display:inline-block;align-self:flex-start;padding:1px 6px;border-radius:4px;background:#00a650;color:#fff;font-size:9.5px;font-weight:700;letter-spacing:.2px;line-height:1.5;margin-bottom:2px;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .rwp .cat-g{position:absolute;top:calc(100% + 6px);left:0;z-index:5;width:min(300px,calc(100vw - 52px));max-height:280px;overflow:auto;background:#fff;border:1px solid #e5e5e5;border-radius:12px;box-shadow:0 10px 28px rgba(0,0,0,.16);padding:5px;display:grid;gap:2px}.rwp .cat-g[hidden]{display:none}
  .rwp .cat-g button{display:flex;flex-direction:column;align-items:flex-start;width:100%;padding:7px 9px;border-radius:8px;text-align:left;font-size:13.5px;font-weight:600;line-height:1.3}.rwp .cat-g button:hover,.rwp .cat-g button:focus-visible{background:#f0f4ff;outline:0}.rwp .cat-g [aria-selected=true]{background:#e8f0ff;color:#0052cc}.rwp .cat-g .nm{max-width:100%;overflow-wrap:anywhere}
  .rwp .cbs{display:grid;gap:10px}.rwp .cb{border:1px solid #e5e5e5;border-radius:10px;padding:10px 12px;min-width:0}.rwp .cb.si{border-color:#06f;box-shadow:0 0 0 1px #06f}.rwp .cb-cab{display:flex;align-items:center;gap:9px;cursor:pointer}.rwp .cb-cab input{width:18px;height:18px;accent-color:#06f;flex:none}.rwp .cb-n{flex:1;min-width:0;font-size:14px;font-weight:700;line-height:1.3;overflow-wrap:anywhere}.rwp .cb-p{flex:none;font-size:14px;color:#06f}.rwp .cb-s{font-size:12.5px;color:#666;margin:4px 0 0 27px;text-wrap:balance}
  .rwp .car{display:flex;gap:6px;overflow-x:auto;scroll-snap-type:x mandatory;margin-top:8px;padding-bottom:2px;scrollbar-width:thin}.rwp .mini{flex:none;width:54px;height:54px;border-radius:8px;overflow:hidden;background:#f3f4f6;scroll-snap-align:start;padding:0;border:1px solid #eef0f3}.rwp .mini img{width:100%;height:100%;object-fit:cover;display:block}
  .rwp .ver{display:flex;align-items:center;gap:8px;width:100%;margin-top:8px;padding:2px 0;color:#06f;font-size:11px;font-weight:600}.rwp .ver::before,.rwp .ver::after{content:'';flex:1;height:1px;background:#06f}.rwp .ver[aria-expanded=true] span::after{content:' ▴'}
  .rwp .cb-l{list-style:none;padding:0;margin:8px 0 0;display:grid;gap:6px}.rwp .cb-l[hidden]{display:none}.rwp .cb-l li{display:flex;align-items:center;gap:8px;font-size:12.5px;line-height:1.3;overflow-wrap:anywhere}.rwp .mini.ch{width:34px;height:34px;border-radius:6px;display:block}.rwp .cb-l.txt li{display:list-item;margin-left:16px;list-style:disc;color:#444}
  .rwp .pv{background:#f3f4f6;border-radius:10px;padding:12px 13px;font-size:13px;color:#666;text-wrap:balance}
  .rwp .info{font-size:12.5px;text-wrap:balance}
  .rwp .ubr{margin-top:2px}.rwp .ubf{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.rwp .ubc{display:inline-flex;align-items:center;gap:7px;min-height:38px;padding:4px 14px 4px 10px;border:1.5px solid #e5e5e5;border-radius:99px;background:#fff;font-size:13.5px;font-weight:700;color:#1a1a1a}.rwp .ubc:hover{border-color:#06f}.rwp .ubc.ok{border-color:#00a650;color:#00753a;background:#f0fbf5}.rwp .ubd{font-size:12.5px;font-weight:700;color:#0052cc;text-decoration:underline;padding:2px}
  .rwp .pin{animation:rwpSalto 1.8s ease-in-out infinite;transform-origin:50% 100%}.rwp .ubc.ok .pin{animation:none}@keyframes rwpSalto{0%,60%,100%{transform:translateY(0)}30%{transform:translateY(-4px)}}@media (prefers-reduced-motion:reduce){.rwp .pin{animation:none}}
  .rwp .zoom{position:absolute;inset:0;z-index:10;background:rgb(0 0 0/.82);display:grid;place-items:center;padding:18px;cursor:zoom-out}.rwp .zoom[hidden]{display:none}.rwp .zoom img{width:min(100%,440px);height:auto;max-height:100%;border-radius:10px;object-fit:contain;background:#fff}.rwp[open]{position:fixed}
  .rwp.rwp-mini{margin:auto;width:min(340px,calc(100vw - 32px));max-height:calc(100dvh - 32px);border-radius:16px}.rwp-mini .mm{padding:20px 18px 18px;display:grid;gap:10px;justify-items:center;text-align:center;overflow:auto}
  .rwp-mini .mm-h{font-size:16.5px;font-weight:800;line-height:1.3;text-wrap:balance}.rwp-mini .mm-t{font-size:13.5px;color:#555;line-height:1.45;text-wrap:balance}.rwp-mini .p{min-height:42px;display:inline-flex;align-items:center;justify-content:center;gap:8px}.rwp-mini .e{width:100%;text-align:left}
  .rwp-mini .mm-ic{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:#e8f0ff;color:#06f}.rwp-mini .mm-ic svg{width:22px;height:22px}
  .rwp-mini .tilde .tc{stroke-dasharray:145;stroke-dashoffset:145;animation:rwpTrazo .5s ease-out forwards}.rwp-mini .tilde .tp{stroke-dasharray:40;stroke-dashoffset:40;animation:rwpTrazo .35s .45s ease-out forwards}.rwp-mini .mm-ok{animation:rwpPop .4s ease-out}
  .rwp .cb.off{background:#fafafa;border-color:#f3c7c7}.rwp .cb.off .cb-cab{opacity:.55;cursor:not-allowed}.rwp .cb.off .cb-cab input{pointer-events:none}.rwp .cb-av{margin:8px 0 2px;display:grid;gap:6px;justify-items:start}.rwp .cb-tag{display:inline-block;font-size:11px;font-weight:700;color:#b42318;background:#fdecec;border-radius:999px;padding:3px 9px;line-height:1.3}.rwp .cb-f{margin:0;font-size:12px;line-height:1.4;color:#555;overflow-wrap:anywhere}.rwp .cb-act{font-size:12.5px;font-weight:700;color:#06f;text-decoration:none;border-bottom:1px solid #06f;line-height:1.3}
  .rwp-mini .mm-1{white-space:nowrap;font-size:clamp(14px,4.6vw,17px)}.rwp-mini .mm-dos{display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%}.rwp-mini .mm-dos button{min-height:44px;white-space:nowrap;padding:0 8px}.rwp-mini .mm-no{border:1.5px solid #e5e5e5;border-radius:10px;background:#fff;color:#1a1a1a;font-weight:700}.rwp-mini .mm-exito{gap:6px;padding:4px 6px}.rwp-mini:has(.mm-exito){width:min(260px,calc(100vw - 48px))}
  .rwp-mini .mm-ver{display:grid;place-items:center;text-decoration:none;color:#06f;font-weight:700}
  .rwp-mini .mm-l{margin:2px 0 4px;padding:0;list-style:none;display:grid;gap:5px;text-align:left;width:100%}.rwp-mini .mm-l li{font-size:13px;line-height:1.35;background:#fdecec;color:#8a1c12;border-radius:8px;padding:7px 10px;overflow-wrap:anywhere}.rwp-mini .mm-a{display:grid;place-items:center;text-decoration:none}.rwp-mini .mm-c{width:100%;min-height:40px;border:0;background:none;color:#555;font-weight:600;font-size:13.5px;cursor:pointer}
  @keyframes rwpTrazo{to{stroke-dashoffset:0}}@keyframes rwpPop{0%{transform:scale(.8);opacity:0}100%{transform:scale(1);opacity:1}}@media (prefers-reduced-motion:reduce){.rwp-mini .tilde .tc,.rwp-mini .tilde .tp{animation:none;stroke-dashoffset:0}.rwp-mini .mm-ok{animation:none}}
  .rwp-lanzar{display:flex;align-items:center;justify-content:center;width:100%;min-height:46px;margin:0 0 14px;border:0;border-radius:8px;background:#06f;color:#fff;font:700 15px 'DM Sans',system-ui,sans-serif;cursor:pointer}`;
  function estilos() { if (document.getElementById('rwp-css-2')) return; const s = document.createElement('style'); s.id = 'rwp-css-2'; s.textContent = CSS; document.head.append(s); }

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
      <div><span class="r">Imágenes *</span><div class="fts"></div><small class="fnota">Hasta 4 imágenes · la primera es la portada</small></div>
      <label><b>Título *</b><input type="text" maxlength="140" class="nom" placeholder="Por ejemplo: Remera de algodón estampada"></label>
      <label><b>Descripción</b><textarea maxlength="1500" class="des" placeholder="Material, medidas, cómo entregás"></textarea></label>
      <div><span class="r">Características</span><div class="ag"><input type="text" maxlength="120" class="ci" placeholder="Por ejemplo: 100% algodón"><button type="button" class="ab" data-ag="c">Agregar</button></div><div class="chs cl1"></div></div>
      <div><span class="r">Variantes</span><div class="seg" role="group">${Object.entries(VT).map(([k, n]) => `<button type="button" data-vt="${k}" aria-pressed="false">${n}</button>`).join('')}</div><div class="ag vb" hidden style="margin-top:8px"><input type="text" maxlength="40" class="vi"><button type="button" class="ab" data-ag="v">Agregar</button></div><div class="chs cl2"></div></div>
      <div class="dos"><label><b>Precio *</b><input type="text" inputmode="numeric" class="pre" placeholder="$"></label><label><b>Precio anterior</b><input type="text" inputmode="numeric" class="ant" placeholder="Opcional"></label></div>
      <button class="p" type="button" data-pub>Publicar</button>`;
    const mal = t => { const e = $('.e'); e.textContent = t; e.hidden = !t; if (t) e.scrollIntoView({ block: 'nearest' }); };
    let subiendo = false;
    const fotos = () => { $('.fts').innerHTML = est.fotos.map((f, i) => `<span class="ft"><img src="${img(f)}" alt="Imagen ${i + 1}">${i ? '' : '<i class="fpo">Portada</i>'}<button type="button" data-fq="${i}" aria-label="Quitar">×</button></span>`).join('')
      + (est.fotos.length < 4 ? `<label class="fmas${subiendo ? ' cargando' : ''}" aria-label="Subir imagen">${subiendo ? '<span class="frueda" aria-hidden="true"></span>' : '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'}<input type="file" accept="image/*" multiple class="fi" ${subiendo ? 'disabled' : ''}></label>` : ''); };
    const chips = (sel, l, k) => { $(sel).innerHTML = l.map((x, i) => `<span class="ch">${esc(x)}<button type="button" data-${k}="${i}" aria-label="Quitar">×</button></span>`).join(''); };
    $('.fts').addEventListener('change', async e => {
      if (!e.target.classList.contains('fi')) return; mal('');
      const elegidas = [...e.target.files].slice(0, Math.max(0, 4 - est.fotos.length)); e.target.value = '';
      for (const a of elegidas) { subiendo = true; fotos(); try { const blob = await achicar(a); est.fotos.push(window.RW_PRUEBA ? await new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(blob); }) : (await pedir('POST', '/fotos?perfil=vendedor', blob)).url); } catch (x) { mal(x.message); } }
      subiendo = false; fotos();
    });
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
        try { const r = await pedir('POST', '/publicaciones', { como: 'vendedor', tipo: 'venta', titulo: x.nombre, productos: [x] }); d.close(); alPublicar(); trasPublicar(r && r.publicacion, pedir); }
        catch (y) { b.disabled = false; b.textContent = 'Publicar'; mal(y.message); }
      }
    });
    d.querySelector('.ci').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); sumar($('.ci'), est.carac, 12, () => chips('.cl1', est.carac, 'cq')); } };
    d.querySelector('.vi').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); sumar($('.vi'), est.vops, 30, () => chips('.cl2', est.vops, 'vq')); } };
    fotos();
  }
  const BORRADOR = 'rwp-borrador';
  const leerBorrador = () => { try { const b = JSON.parse(localStorage.getItem(BORRADOR) || 'null'); return b && Date.now() - b.t < 7 * 864e5 ? b : null; } catch (_) { return null; } };
  const borrarBorrador = () => { try { localStorage.removeItem(BORRADOR); } catch (_) {} };
  const ICO_FLECHA = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ICO_UBIC = '<svg class="pin" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><defs><linearGradient id="rwpPin" x1="0" y1="0" x2="1" y2="1"><stop offset="50%" stop-color="#0066ff"/><stop offset="50%" stop-color="#00a650"/></linearGradient></defs><path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" fill="url(#rwpPin)"/><circle cx="12" cy="10" r="2.6" fill="#fff"/></svg>';
  const medir = document.createElement('canvas').getContext('2d');
  function ajustarEjemplo(el) {
    const txt = el.getAttribute('placeholder') || '', cs = getComputedStyle(el);
    const ancho = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 2;
    if (!txt || ancho <= 0) return;
    let px = 14;
    for (; px > 11; px -= 0.5) { medir.font = `400 ${px}px 'DM Sans', system-ui, sans-serif`; if (medir.measureText(txt).width <= ancho) break; }
    el.style.setProperty('--ph', px + 'px');
  }
  const ICO_ENLACE = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ICO_TILDE = '<svg class="tilde" viewBox="0 0 52 52" width="64" height="64" aria-hidden="true"><circle class="tc" cx="26" cy="26" r="23" fill="none" stroke="#00a650" stroke-width="3.5"/><path class="tp" d="M15 27l7 7 15-16" fill="none" stroke="#00a650" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function miniModal(html, etiqueta) {
    estilos();
    const m = document.createElement('dialog'); m.className = 'rwp rwp-mini'; m.setAttribute('aria-label', etiqueta);
    m.innerHTML = html; document.body.append(m); m.addEventListener('close', () => m.remove()); m.showModal();
    m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-cerrar]')) m.close(); });
    return m;
  }
  function comboDesactualizado(faltan, enlace) {
    const lista = (faltan || []).map(n => `<li>${esc(n)}</li>`).join('');
    const ok = /^https:\/\/revendeways\.shop\/[a-z-]+\.html\?rwCombo=/.test(enlace || '');
    return miniModal(`<div class="mm"><h3 class="mm-h">Tu combo necesita actualización</h3><p class="mm-t">${faltan && faltan.length > 1 ? 'Estos productos ya no están disponibles:' : 'Este producto ya no está disponible:'}</p>${lista ? `<ul class="mm-l">${lista}</ul>` : ''}${ok ? `<a class="p mm-a" href="${esc(enlace)}">Actualizar combo</a>` : ''}<button class="s mm-c" type="button" data-cerrar>Ahora no</button></div>`, 'Combo para actualizar');
  }
  const preguntarHistoria = () => new Promise(ok => {
    const m = miniModal(`<div class="mm"><h3 class="mm-h mm-1">¿Compartir también en historias?</h3><p class="mm-t">Se ve 24 horas y se puede comprar desde la historia.</p><div class="mm-dos"><button class="p" type="button" data-h="si">Compartir</button><button class="s mm-no" type="button" data-h="">Por ahora no</button></div></div>`, 'Compartir en historias');
    let r = false;
    m.querySelectorAll('[data-h]').forEach(b => { b.onclick = () => { r = b.dataset.h === 'si'; m.close(); }; });
    m.addEventListener('close', () => ok(r));
    m.querySelector('.p').focus();
  });
  const publicadoConExito = () => new Promise(ok => {
    const m = miniModal(`<div class="mm mm-exito"><span class="mm-ok">${ICO_TILDE}</span><h3 class="mm-h">Publicado con éxito</h3></div>`, 'Publicado con éxito');
    m.setAttribute('role', 'alertdialog'); m.addEventListener('close', () => ok());
    setTimeout(() => { if (m.open) m.close(); }, 2000);
  });
  const cargarImg = src => new Promise(ok => { if (!src) return ok(null); const i = new Image(); i.crossOrigin = 'anonymous'; const t = setTimeout(() => ok(null), 8000); i.onload = () => { clearTimeout(t); ok(i); }; i.onerror = () => { clearTimeout(t); ok(null); }; i.src = src; });
  const srcDibujo = u => { const s0 = String(u || ''); if (s0.startsWith('data:image/')) return s0; return /^(\/fotos\/|https:\/\/)/.test(s0) ? origen + '/api/imagen?src=' + encodeURIComponent(s0) : ''; };
  function redondo(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function cubrir(g, im, x, y, w, h) { if (!im) { g.fillStyle = '#dceaff'; g.fillRect(x, y, w, h); return; } const r = Math.max(w / im.width, h / im.height); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.drawImage(im, x + (w - im.width * r) / 2, y + (h - im.height * r) / 2, im.width * r, im.height * r); g.restore(); }
  function partir(g, texto, ancho) { const l = []; let a = ''; for (const w of String(texto || '').split(/\s+/)) { const n = a ? a + ' ' + w : w; if (g.measureText(n).width > ancho && a) { l.push(a); a = w; } else a = n; } if (a) l.push(a); if (l.length > 2) l[1] = l[1].replace(/\s*\S*$/, '…'); return l; }
  async function tarjetaHistoria(p) {
    const W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    const F = (peso, px) => `${peso} ${px}px 'DM Sans', system-ui, sans-serif`;
    const a = p.autor || {}, nombre = `${a.nombre || ''} ${a.apellido || ''}`.trim() || 'Wayshop', prod = (p.productos || [])[0] || (p.propios || [])[0];
    const fotos = (p.combo ? (p.productos || []).map(x => x.imagen) : (p.propios || []).length === 1 ? ((p.propios[0].fotos || []).length ? p.propios[0].fotos : [p.propios[0].imagen]) : [...(p.productos || []), ...(p.propios || [])].map(x => x.imagen)).filter(Boolean).slice(0, 6);
    const [av, ...ims] = await Promise.all([cargarImg(a.id ? origen + '/api/imagen?perfil=' + encodeURIComponent(a.id) : ''), ...fotos.map(f => cargarImg(srcDibujo(f)))]);
    g.fillStyle = '#f0f4ff'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff'; redondo(g, 60, 70, W - 120, 210, 40); g.fill();
    g.save(); g.beginPath(); g.arc(166, 175, 70, 0, Math.PI * 2); g.clip(); if (av) cubrir(g, av, 96, 105, 140, 140); else { g.fillStyle = '#e4e6eb'; g.fillRect(96, 105, 140, 140); } g.restore();
    let t = 58; g.font = F(800, t); while (g.measureText(nombre).width > W - 420 && t > 34) { t -= 2; g.font = F(800, t); }
    g.fillStyle = '#1a1a1a'; g.textAlign = 'left'; g.fillText(nombre, 266, 168);
    g.font = F(800, 40); const wa = g.measureText('Way').width; g.fillStyle = '#0066ff'; g.fillText('Way', 266, 228); g.fillStyle = '#1b7f3d'; g.fillText('shop', 266 + wa, 228);
    const L = 960, top = 320, n = Math.max(1, ims.length);
    g.save(); redondo(g, 60, top, L, L, 36); g.clip(); g.fillStyle = '#fff'; g.fillRect(60, top, L, L);
    if (n === 1) cubrir(g, ims[0], 60, top, L, L);
    else if (n === 2) { const c = (L - 10) / 2; cubrir(g, ims[0], 60, top, c, L); cubrir(g, ims[1], 70 + c, top, c, L); }
    else if (n === 3) { const c = (L - 10) / 2; cubrir(g, ims[0], 60, top, c, L); cubrir(g, ims[1], 70 + c, top, c, c); cubrir(g, ims[2], 70 + c, top + c + 10, c, c); }
    else { const cols = n <= 4 ? 2 : 3, c = (L - 10 * (cols - 1)) / cols, f = (L - 10) / 2; ims.slice(0, cols * 2).forEach((im, k) => cubrir(g, im, 60 + (k % cols) * (c + 10), top + Math.floor(k / cols) * (f + 10), c, f)); }
    g.restore();
    const titulo = p.combo ? p.combo.nombre : p.titulo || (prod ? prod.nombre : 'Publicación');
    g.textAlign = 'center'; g.fillStyle = '#1a1a1a'; g.font = F(800, 58);
    const lineas = partir(g, titulo, 900); lineas.forEach((l, k) => g.fillText(l, W / 2, top + L + 100 + k * 70));
    let y = top + L + 100 + lineas.length * 70 + 20;
    const precio = p.combo ? p.combo.precio : prod ? prod.precio : 0, antes = p.combo ? p.combo.antes : prod ? prod.antes : 0;
    if (precio) {
      const pr = pesos(precio), an = antes > precio ? pesos(antes) : '';
      g.font = F(800, 84); const wp = g.measureText(pr).width; g.font = F(600, 46); const wan = an ? g.measureText(an).width + 24 : 0, x0 = (W - wp - wan) / 2;
      g.textAlign = 'left'; if (an) { g.fillStyle = '#d93025'; g.fillText(an, x0, y + 40); g.fillRect(x0, y + 24, wan - 24, 4); }
      g.fillStyle = '#0066ff'; g.font = F(800, 84); g.fillText(pr, x0 + wan, y + 44);
    }
    g.textAlign = 'center'; g.fillStyle = '#1b7f3d'; redondo(g, 190, H - 300, W - 380, 110, 55); g.fill(); g.fillStyle = '#fff'; g.font = F(800, 44); g.fillText('Comprá directo en Wayshop', W / 2, H - 230);
    return new Promise(ok => { try { cv.toBlob(ok, 'image/jpeg', 0.86); } catch (_) { ok(null); } });
  }
  async function compartirEnHistoria(pub, pedir) {
    const blob = await tarjetaHistoria(pub); if (!blob) throw new Error('sin imagen');
    const imagen = window.RW_PRUEBA ? await new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(blob); }) : (await pedir('POST', '/fotos?perfil=vendedor', blob)).url;
    await pedir('POST', '/historias', { pub: pub.id, imagen });
  }
  async function trasPublicar(pub, pedir) {
    if (pub && pub.id && await preguntarHistoria()) {
      try { await compartirEnHistoria(pub, pedir); } catch (_) { avisoCompacto('La publicación quedó en el inicio, pero no pudimos compartirla en historias. Probá de nuevo desde Wayshop.'); return; }
    }
    await publicadoConExito();
  }
  const avisoCompacto = (texto, boton = 'Entendido') => miniModal(`<div class="mm"><p class="mm-t">${esc(texto)}</p><button class="p" type="button" data-cerrar>${esc(boton)}</button></div>`, 'Aviso');
  async function abrir({ pedir, alPublicar = () => {}, texto = '' }) {
    estilos();
    const d = document.createElement('dialog'); d.className = 'rwp'; d.setAttribute('aria-label', 'Crear publicación');
    const $ = s => d.querySelector(s), $$ = s => [...d.querySelectorAll(s)];
    const previo = leerBorrador();
    const est = { tipo: 'productos', tienda: '', elegidos: new Map(), combo: '', modoPromo: '', op: null, turno: 0 };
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
    const tiendaAct = () => activas.find(t => t.id === est.tienda) || null;
    $('.c').innerHTML = `<div class="e" role="alert" hidden></div>
      <div class="sec cat-sec"><div class="cat-w"><button type="button" class="cat-b" aria-haspopup="listbox" aria-expanded="false"><span class="cat-t">Elegí la categoría</span>${ICO_FLECHA}</button><div class="cat-g" role="listbox" aria-label="Categoría (tienda)" hidden>${activas.map(t => `<button type="button" role="option" data-tienda="${esc(t.id)}" aria-selected="false"><span class="etq">${esc(t.categoria)}</span><span class="nm">${esc(t.nombre)}</span></button>`).join('')}</div></div></div>
      <div class="seg" role="group" aria-label="Qué querés publicar">${[['combo', 'Combo'], ['promocion', 'Promoción'], ['productos', 'Productos']].map(([k, n]) => `<button type="button" data-tipo="${k}">${n}</button>`).join('')}</div>
      <label><b>Título</b><input type="text" class="tit" maxlength="120" placeholder="Ej.: Zapatillas urbanas nuevas"></label>
      <label><b>Descripción</b><textarea maxlength="800" placeholder="Contá qué ofrecés y cómo entregás">${esc(texto)}</textarea></label>
      <div class="sec zona"></div>
      <p class="n info"></p>
      <div class="sec ub"><h3 class="st">Tu ubicación para</h3><p class="sub">Compartí tu ubicación para que las personas te encuentren más fácilmente.</p><span class="r ubr">Compartir mi ubicación</span><div class="ubf"><button type="button" class="ubc">${ICO_UBIC}<span class="ubtx">Compartir</span></button><button type="button" class="ubd" hidden>Usar mi domicilio</button></div></div>
      ${genero ? '' : '<div class="sec"><span class="r">En los avisos, ¿cómo te nombramos?</span><div class="seg gen" role="group"><button type="button" data-g="vendedora">La vendedora</button><button type="button" data-g="vendedor">El vendedor</button></div></div>'}`;
    d.insertAdjacentHTML('beforeend', '<footer><button class="p" type="button">Publicar</button></footer>');
    d.insertAdjacentHTML('beforeend', '<div class="zoom" hidden><img alt=""></div>');
    const ej = () => $$('input[placeholder], textarea[placeholder]').forEach(ajustarEjemplo);
    ej(); const ro = window.ResizeObserver ? new ResizeObserver(ej) : null; if (ro) ro.observe($('.c'));

    const guardarBorrador = () => {
      try { localStorage.setItem(BORRADOR, JSON.stringify({ t: Date.now(), tipo: est.tipo, tienda: est.tienda, combo: est.combo, modoPromo: est.modoPromo, titulo: $('.tit').value, texto: $('textarea').value, elegidos: [...est.elegidos.entries()] })); } catch (_) {}
    };
    if (previo) {
      if (previo.titulo) $('.tit').value = previo.titulo;
      if (previo.texto && !texto) $('textarea').value = previo.texto;
    }
    $('.tit').oninput = guardarBorrador; $('textarea').oninput = guardarBorrador;

    const ubicar = t => {
      const si = t === 'telefono';
      $('.ubc').classList.toggle('ok', si); $('.ubc').setAttribute('aria-pressed', si);
      $('.ubtx').textContent = si ? 'Ubicación compartida ✓' : 'Compartir'; $('.ubd').hidden = !si; $('.ubc').disabled = false; $('.ubd').disabled = false;
    };
    ubicar(est.op.ubicacion);
    const cambiarUbic = async (usarTelefono, b) => {
      b.disabled = true; mal('');
      try {
        let ubicacion = null;
        if (usarTelefono) ubicacion = await new Promise((ok, no) => (navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => ok({ lat: p.coords.latitude, lon: p.coords.longitude }), () => no(new Error('No pudimos leer tu ubicación. Permitila en el navegador y probá de nuevo.')), { timeout: 10000 }) : no(new Error('Este navegador no comparte la ubicación.'))));
        ubicar((await pedir('POST', '/vendedor/perfil', { ubicacion })).ubicacion);
      } catch (x) { mal(x.message); b.disabled = false; }
    };
    $('.ubc').onclick = e => { if (!e.currentTarget.classList.contains('ok')) cambiarUbic(true, e.currentTarget); };
    $('.ubd').onclick = e => cambiarUbic(false, e.currentTarget);

    const globo = $('.cat-g'), catB = $('.cat-b');
    const abrirGlobo = si => { globo.hidden = !si; catB.setAttribute('aria-expanded', si); if (si) (globo.querySelector('[aria-selected=true]') || globo.querySelector('button')).focus(); };
    catB.onclick = () => abrirGlobo(globo.hidden);
    globo.addEventListener('keydown', e => {
      const l = [...globo.querySelectorAll('button')], i = l.indexOf(document.activeElement);
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); abrirGlobo(false); catB.focus(); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); l[(i + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length].focus(); }
    });
    d.addEventListener('click', e => { if (!globo.hidden && !e.target.closest('.cat-w')) abrirGlobo(false); });
    const pintarCategoria = () => {
      const t = tiendaAct();
      $('.cat-t').innerHTML = t ? `<span class="etq">${esc(t.categoria)}</span><span class="nm">${esc(t.nombre)}</span>` : 'Elegí la categoría';
      catB.classList.toggle('con', !!t);
      globo.querySelectorAll('[data-tienda]').forEach(b => b.setAttribute('aria-selected', b.dataset.tienda === est.tienda));
    };

    const fila = (tipo, valor, marcado, foto, titulo, sub) => `<label><input type="${tipo}" name="rwp" value="${esc(valor)}" ${marcado ? 'checked' : ''}>${foto ? `<img src="${img(foto)}" alt="" loading="lazy">` : ''}<span>${esc(titulo)}<br><small>${sub}</small></span></label>`;
    const carrusel = l => (l.length ? `<div class="car">${l.slice(0, 12).map(x => `<button type="button" class="mini" data-zoom="${esc(img(x.imagen))}" aria-label="Ver ${esc(x.nombre)}">${x.imagen ? `<img src="${img(x.imagen)}" alt="" loading="lazy">` : ''}</button>`).join('')}</div>` : '');
    const INFO = {
      combo: 'El combo aparece en el inicio de Wayshop y en tu perfil, con los precios de tu tienda. Si cambiás un precio o se termina el stock, se actualiza solo.',
      promocion: 'La promoción aparece en el inicio de Wayshop y en tu perfil, con los precios de tu tienda. Si cambiás un precio o se termina el stock, se actualiza sola.',
      productos: 'Los productos aparecen en el inicio de Wayshop y en tu perfil, con los precios de tu tienda. Si cambiás un precio o se termina el stock, se actualizan solos.',
    };

    const cache = new Map();
    const sinTilde = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    async function todosDeTienda(tienda, promo) {
      const k = tienda + ':' + (promo ? 1 : 0);
      if (cache.has(k)) return cache.get(k);
      const l = []; let desde = 0;
      for (let i = 0; i < 15 && desde != null; i++) { const r = await pedir('GET', `/vendedor/productos?tienda=${encodeURIComponent(tienda)}&promo=${promo ? 1 : 0}&desde=${desde}`); l.push(...r.productos); desde = r.siguiente; }
      l.forEach(p => { p.palabras = sinTilde([p.nombre, ...(p.caracteristicas || [])].join(' ')).split(/[^a-z0-9ñ]+/).filter(Boolean); });
      cache.set(k, l); return l;
    }
    const reglas = () => (est.tipo === 'promocion' && est.modoPromo === 'descuento' ? { max: 10, promo: true } : { max: 4, promo: false });
    function pintarElegidos() {
      const c = $('.selp'); if (!c) return;
      const { max } = reglas();
      c.innerHTML = [...est.elegidos.entries()].map(([k, p]) => `<div class="it">${p.imagen ? `<img src="${img(p.imagen)}" alt="">` : ''}<span>${esc(p.nombre)}<br><small>${pesos(p.precio)}</small></span><button type="button" data-quitar="${esc(k)}" aria-label="Quitar ${esc(p.nombre)}">×</button></div>`).join('');
      const n = $('.cuantos'); if (n) n.textContent = `(${est.elegidos.size}/${max})`;
      const b = $('.elegir'); if (b) b.textContent = est.elegidos.size ? 'Cambiar productos' : 'Elegir productos';
    }
    async function elegirProductos() {
      const { max, promo } = reglas();
      const m = document.createElement('dialog'); m.className = 'rwp'; m.setAttribute('aria-label', 'Elegir productos');
      const marcados = new Map(est.elegidos);
      m.innerHTML = `<header><h2>Elegir productos <span class="cnt"></span></h2><button class="x" type="button" aria-label="Cerrar">×</button></header><div class="c"><input type="search" placeholder="Buscar producto" aria-label="Buscar producto" autocomplete="off"><div class="e" role="alert" hidden></div><div class="l"><p class="n">Cargando productos...</p></div></div><footer><button class="p ok" type="button">Listo</button></footer>`;
      estilos(); document.body.append(m); m.addEventListener('close', () => m.remove()); m.showModal();
      const q2 = s => m.querySelector(s), lista = q2('.l'), err = t2 => { q2('.e').textContent = t2; q2('.e').hidden = !t2; };
      q2('.x').onclick = () => m.close(); ajustarEjemplo(q2('input'));
      const cnt = () => { q2('.cnt').textContent = `(${marcados.size}/${max})`; };
      let todos = [];
      const pintar = () => {
        const ts = sinTilde(q2('input').value.trim()).split(/\s+/).filter(Boolean);
        const v = ts.length ? todos.filter(p => ts.every(x => p.palabras.some(w => w.startsWith(x)))) : todos;
        lista.innerHTML = v.slice(0, 120).map(p => { const k = p.cat + ':' + p.id; return fila('checkbox', k, marcados.has(k), p.imagen, p.nombre, (p.pct ? `<s>${pesos(p.antes)}</s> ` : '') + `<b>${pesos(p.precio)}</b>`); }).join('') || '<p class="n">No encontramos productos con ese nombre.</p>';
      };
      try { todos = await todosDeTienda(est.tienda, promo); } catch (x) { lista.innerHTML = `<p class="e">${esc(x.message)}</p>`; return; }
      if (!m.isConnected) return;
      q2('input').oninput = pintar;
      m.addEventListener('change', e => {
        const i = e.target; if (i.type !== 'checkbox') return; err('');
        if (i.checked && marcados.size >= max) { i.checked = false; return err(`Podés elegir hasta ${max} productos.`); }
        const p = todos.find(x => x.cat + ':' + x.id === i.value);
        if (i.checked && p) marcados.set(i.value, p); else marcados.delete(i.value);
        cnt();
      });
      q2('.ok').onclick = () => { est.elegidos = marcados; pintarElegidos(); guardarBorrador(); mal(''); m.close(); };
      cnt(); pintar(); q2('input').focus();
    }
    const bloqueElegir = nota => `<span class="r">Productos <span class="cuantos"></span></span><div class="selp"></div><button class="p cl elegir" type="button" style="margin-top:8px">Elegir productos</button>${nota ? `<p class="n" style="margin-top:8px">${nota}</p>` : ''}`;

    function pintarCombos(z) {
      const l = est.op.combos.filter(c => c.tienda === est.tienda);
      if (l.some(c => c.id === est.combo && c.faltan && c.faltan.length)) est.combo = '';
      if (!l.length) { z.innerHTML = '<h3 class="st">Combos</h3><p class="n">No tenés combos activos en esta categoría. Crealos en "Mis tiendas guardadas" de Revende Ways.</p>'; return; }
      z.innerHTML = `<h3 class="st">Combos</h3><div class="cbs">${l.map(c => { const items = c.items && c.items.length ? c.items : c.productos.map(nombre => ({ nombre, imagen: '' }));
        const falta = c.faltan && c.faltan.length;
        return `<div class="cb ${est.combo === c.id && !falta ? 'si' : ''} ${falta ? 'off' : ''}"><label class="cb-cab"><input type="radio" name="rwpc" value="${esc(c.id)}" ${est.combo === c.id && !falta ? 'checked' : ''}><span class="cb-n">${esc(c.nombre)}</span><b class="cb-p">${pesos(c.precio)}</b></label>${falta ? `<div class="cb-av"><span class="cb-tag">Necesita actualización</span><p class="cb-f">Sin stock: ${esc(c.faltan.join(', '))}</p><a class="cb-act" href="${esc(c.actualizar || '')}">Actualizar combo</a></div>` : ''}${carrusel(items.filter(x => x.imagen))}
          <button type="button" class="ver" aria-expanded="false"><span>Ver combo</span></button><ul class="cb-l" hidden>${items.map(x => `<li>${x.imagen ? `<button type="button" class="mini ch" data-zoom="${esc(img(x.imagen))}" aria-label="Ver ${esc(x.nombre)}"><img src="${img(x.imagen)}" alt="" loading="lazy"></button>` : '<span class="mini ch"></span>'}<span>${esc(x.nombre)}</span></li>`).join('')}</ul></div>`; }).join('')}</div>`;
    }
    async function pintarPromos(z) {
      const t = tiendaAct(), pr = t && t.promo;
      if (!pr || (!pr.rangos.length && !pr.regalo)) { est.modoPromo = ''; z.innerHTML = '<h3 class="st">Promociones</h3><div class="pv">No tenés promociones activas. Crealas en "Mis tiendas guardadas" de Revende Ways.</div>'; return; }
      if (!est.modoPromo || (est.modoPromo === 'descuento' && !pr.rangos.length) || (est.modoPromo === 'regalo' && !pr.regalo)) est.modoPromo = pr.rangos.length ? 'descuento' : 'regalo';
      const rango = r => `${r.porcentaje}% en compras ${r.hasta ? `de ${pesos(r.de)} a ${pesos(r.hasta)}` : `desde ${pesos(r.de)}`}`;
      const tarjeta = (modo, titulo, info, sub) => `<div class="cb ${est.modoPromo === modo ? 'si' : ''}"><label class="cb-cab"><input type="radio" name="rwpp" value="${modo}" ${est.modoPromo === modo ? 'checked' : ''}><span class="cb-n">${esc(titulo)}</span></label><p class="cb-s">${sub}</p><div class="car" data-car="${modo}"></div>
        <button type="button" class="ver" aria-expanded="false"><span>Ver promoción</span></button><ul class="cb-l txt" hidden>${info}</ul></div>`;
      z.innerHTML = `<h3 class="st">Promociones</h3><div class="cbs">${pr.rangos.length ? tarjeta('descuento', pr.nombre, pr.rangos.map(r => `<li>${esc(rango(r))}</li>`).join(''), esc(pr.rangos.length === 1 ? rango(pr.rangos[0]) : `Hasta ${Math.max(...pr.rangos.map(r => r.porcentaje))}% de descuento`)) : ''}
        ${pr.regalo ? tarjeta('regalo', 'Producto de regalo', `<li>Con una compra mayor a ${pesos(pr.regalo.condicionDe)} el cliente elige un regalo.</li>${pr.regalo.regaloHasta ? `<li>Regalos de ${pesos(pr.regalo.regaloDe)} a ${pesos(pr.regalo.regaloHasta)}.</li>` : ''}<li>La compra se hace en tu tienda de Revende Ways, donde se suma el regalo.</li>`, `Con una compra mayor a <b>${pesos(pr.regalo.condicionDe)}</b> te llevás un regalo.`) : ''}</div>
        <div class="sec">${bloqueElegir(est.modoPromo === 'regalo' ? 'Hasta 4 productos de la tienda. En la publicación, "Catálogo" y la compra llevan a tu tienda de Revende Ways.' : 'Solo los productos con descuento de la promoción.')}</div>`;
      pintarElegidos();
      const yo = ++est.turno;
      try {
        if (pr.rangos.length) { const l = await todosDeTienda(est.tienda, true); if (yo === est.turno && z.isConnected) { const c = z.querySelector('[data-car=descuento]'); if (c) c.outerHTML = carrusel(l); } }
        if (pr.regalo) {
          const l = (await todosDeTienda(est.tienda, false)).filter(p => p.precio >= pr.regalo.regaloDe && (!pr.regalo.regaloHasta || p.precio <= pr.regalo.regaloHasta));
          if (yo === est.turno && z.isConnected) { const c = z.querySelector('[data-car=regalo]'); if (c) c.outerHTML = carrusel(l); }
        }
      } catch (_) {  }
    }
    function dibujar() {
      $$('[data-tipo]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tipo === est.tipo));
      $('.info').textContent = INFO[est.tipo]; mal('');
      pintarCategoria();
      const z = $('.zona');
      if (!est.tienda) { z.innerHTML = '<p class="n">Elegí una categoría para ver tus combos, promociones y productos.</p>'; return; }
      if (est.tipo === 'combo') return pintarCombos(z);
      if (est.tipo === 'promocion') return pintarPromos(z);
      z.innerHTML = bloqueElegir('Hasta 4 productos de la misma tienda. Precio, variantes, características y fotos se completan solos.'); pintarElegidos();
    }
    const cambiar = fn => { fn(); dibujar(); guardarBorrador(); };
    d.addEventListener('click', e => {
      const tp = e.target.closest('[data-tipo]'); if (tp) return cambiar(() => { if (est.tipo !== tp.dataset.tipo) { est.tipo = tp.dataset.tipo; est.elegidos.clear(); est.combo = ''; } });
      const op = e.target.closest('[data-tienda]'); if (op) { abrirGlobo(false); catB.focus(); return cambiar(() => { if (est.tienda !== op.dataset.tienda) { est.tienda = op.dataset.tienda; est.elegidos.clear(); est.combo = ''; est.modoPromo = ''; } }); }
      if (e.target.closest('.elegir')) { elegirProductos(); return; }
      const qx = e.target.closest('[data-quitar]'); if (qx) { est.elegidos.delete(qx.dataset.quitar); pintarElegidos(); guardarBorrador(); return; }
      const ver = e.target.closest('.ver'); if (ver) { const l = ver.nextElementSibling, si = l.hidden; l.hidden = !si; ver.setAttribute('aria-expanded', si); return; }
      const zm = e.target.closest('[data-zoom]'); if (zm && zm.dataset.zoom) { const v = $('.zoom'); v.querySelector('img').src = zm.dataset.zoom; v.hidden = false; return; }
      if (e.target.closest('.zoom')) { $('.zoom').hidden = true; return; }
      const g = e.target.closest('[data-g]'); if (g) { est.genero = g.dataset.g; $$('[data-g]').forEach(x => x.setAttribute('aria-pressed', x === g)); }
    });
    d.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('.zoom').hidden) { e.preventDefault(); $('.zoom').hidden = true; } });
    d.addEventListener('change', e => {
      const i = e.target;
      if (i.name === 'rwpc') {
        const cb = est.op.combos.find(c => c.id === i.value);
        if (cb && cb.faltan && cb.faltan.length) { i.checked = false; const ant = $$('[name=rwpc]').find(x => x.value === est.combo); if (ant) ant.checked = true; comboDesactualizado(cb.faltan, cb.actualizar); return; }
        if (cb && cb.productos.length > 10) { i.checked = false; const ant = $$('[name=rwpc]').find(x => x.value === est.combo); if (ant) ant.checked = true; avisoCompacto('Solo se permite publicar Combos de hasta 10 productos.'); return; }
        est.combo = i.value; $$('.cb').forEach(c => c.classList.toggle('si', !!c.querySelector('input:checked'))); guardarBorrador();
      }
      if (i.name === 'rwpp' && est.modoPromo !== i.value) { est.modoPromo = i.value; est.elegidos.clear(); dibujar(); guardarBorrador(); }
    });
    const espera = ms => new Promise(ok => setTimeout(ok, ms));
    $('footer .p').onclick = async e => {
      const b = e.currentTarget; mal('');
      if (!est.tienda) return mal('Elegí una categoría.');
      if (est.tipo === 'combo' && !est.combo) return mal('Elegí un combo.');
      if (est.tipo === 'promocion' && !est.modoPromo) return mal('Esta categoría no tiene promociones activas.');
      if (est.tipo !== 'combo' && !est.elegidos.size) return mal('Elegí al menos un producto.');
      if (!genero && !est.genero) return mal('Elegí cómo te nombramos en los avisos.');
      b.disabled = true; b.textContent = 'Publicando...'; guardarBorrador();
      const combo = est.op.combos.find(c => c.id === est.combo);
      const cuerpo = { como: 'vendedor', tipo: est.tipo, titulo: $('.tit').value.trim(), texto: $('textarea').value, tienda: combo ? combo.tienda : est.tienda, comboId: est.combo || undefined,
        regalo: est.tipo === 'promocion' && est.modoPromo === 'regalo' ? true : undefined, productos: [...est.elegidos.values()].map(p => ({ cat: p.cat, id: p.id })) };
      try {
        if (est.genero) await pedir('POST', '/vendedor/perfil', { genero: est.genero });
        let r;
        try { r = await pedir('POST', '/publicaciones', cuerpo); } catch (x) {
          if (!x.sinEnlace) throw x;
          b.disabled = false; b.textContent = 'Publicar';
          await generarEnlace(cuerpo.tienda);
          return;
        }
        borrarBorrador(); if (ro) ro.disconnect(); d.close(); alPublicar(r.publicacion); trasPublicar(r.publicacion, pedir);
      } catch (x) {
        b.disabled = false; b.textContent = 'Publicar';
        if (x.comboDesactualizado) { comboDesactualizado(x.faltan || [], x.actualizar); return; }
        mal(x.message + ' Lo que armaste quedó guardado.');
      }
    };
    function generarEnlace(tienda) {
      return new Promise(listo => {
        const m = miniModal(`<div class="mm"><span class="mm-ic">${ICO_ENLACE}</span><h3 class="mm-h">Antes de continuar, generá el enlace</h3><p class="mm-t">Lo usamos en el botón "Catálogo" de la publicación para llevar a tu tienda de Revende Ways.</p><p class="e" role="alert" hidden></p><button class="p gen" type="button">${ICO_ENLACE}<span>Generar</span></button></div>`, 'Generar enlace');
        m.addEventListener('close', () => listo());
        const g = m.querySelector('.gen'), er = m.querySelector('.e');
        g.onclick = async () => {
          g.disabled = true; g.querySelector('span').textContent = 'Generando...'; er.hidden = true;
          for (let intento = 1; intento <= 3; intento++) {
            try {
              await pedir('POST', '/vendedor/enlace-tienda', { tienda });
              m.close();
              const ok = miniModal(`<div class="mm"><span class="mm-ok">${ICO_TILDE}</span><h3 class="mm-h">¡Enlace generado!</h3><p class="mm-t">Ya quedó adjunto al botón "Catálogo". Tocá "Publicar" para terminar.</p><button class="p" type="button" data-cerrar>Continuar</button></div>`, 'Enlace generado');
              ok.querySelector('.p').focus(); return;
            } catch (x) {
              if (intento === 3) { er.textContent = x.message; er.hidden = false; g.disabled = false; g.querySelector('span').textContent = 'Generar'; }
              else await espera(intento * 2000);
            }
          }
        };
      });
    }
    if (previo && activas.some(t => t.id === previo.tienda)) {
      est.tienda = previo.tienda; est.tipo = previo.tipo || 'productos'; est.combo = previo.combo || ''; est.modoPromo = previo.modoPromo || '';
      est.elegidos = new Map(Array.isArray(previo.elegidos) ? previo.elegidos : []);
    } else est.tipo = est.op.combos.length ? 'combo' : 'productos';
    dibujar();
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
    if (!window.firebase || !firebase.auth) { miniModal('<div class="mm"><h3 class="mm-h">No pudimos abrir tu sesión</h3><p class="mm-t">Recargá la página e intentá de nuevo.</p><div class="mm-dos"><button class="p" type="button" data-cerrar style="grid-column:1/-1">Entendido</button></div></div>', 'No pudimos abrir tu sesión'); return Promise.resolve(null); }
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
    caja.innerHTML = '<h3 class="t">Publicar en <b class="w">Way</b><b class="s">shop</b></h3><button type="button" class="in">¿Qué querés vender hoy?</button><div class="pie"><button type="button" class="mp">Mis publicaciones</button><button type="button" class="pb">Publicar</button></div>';
    const b = caja.querySelector('.pb'), m = caja.querySelector('.mp'), entrada = caja.querySelector('.in');
    const sesion = async callado => {
      if (window.RW_PRUEBA) return window.RW_PRUEBA;
      const u = usuarioFirebase() || (await entrarSolo()) || (callado ? null : await pedirIngreso());
      if (!u) return null;
      return async (metodo, ruta, datos) => {
        let r, j;
        const crudo = datos instanceof Blob;
        try { r = await fetch(origen + '/api' + ruta, { method: metodo, headers: { Authorization: 'Bearer ' + await u.getIdToken(), ...(datos ? { 'Content-Type': crudo ? datos.type : 'application/json' } : {}) }, body: datos ? (crudo ? datos : JSON.stringify(datos)) : undefined }); j = await r.json(); } catch (_) { throw new Error('No pudimos conectarnos. Probá de nuevo.'); }
        if (!j.ok) { const er = new Error(j.error); Object.assign(er, j); throw er; } return j;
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
