// Arma un redsocial.html con TODO adentro (estilos, funciones, registro y demostración).
// Se abre con doble clic. Si al lado hay un config.js, usa esa configuración.
//   npm run unico   →   unico/redsocial.html
import { readFileSync as leer, writeFileSync, mkdirSync } from 'node:fs';
const f = n => leer(new URL('../publico/' + n, import.meta.url), 'utf8');
const js = t => '<script>\n' + t.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--') + '\n</script>';
// El registro pasa a ser una pantalla del mismo archivo: redsocial.html?pagina=registro
const enlaces = t => t.replace(/registro\.html\?modo=/g, '?pagina=registro&modo=').replace(/registro\.html/g, '?pagina=registro');
const red = f('redsocial.html'), reg = f('registro.html');
const inicio = t => t.replace(/href="redsocial\.html"/g, 'href="?"');
const cuerpo = t => t.slice(t.indexOf('<body>') + 6, t.indexOf('<script src="config.js">')).trim();
const guion = t => t.slice(t.lastIndexOf('<script>') + 8, t.lastIndexOf('</script>')).trim();
const pagina = (nombre, t) => `<template id="pag-${nombre}">\n${inicio(enlaces(cuerpo(t)))}\n</template>`;

let comun = f('comun.js').replace("await cargar('demo.js');", 'await null; window.RED_CARGAR_DEMO();');
if (!comun.includes('RED_CARGAR_DEMO')) throw new Error('Cambió comun.js: revisar unificar.mjs');
const registro = enlaces(guion(reg)).replace(/<a class="btn claro ancho" data-ejemplo[^>]*>[^<]*<\/a>/, '').replace("location.href = 'redsocial.html' + ", "location.href = location.pathname + ");
if (!registro.includes('location.pathname')) throw new Error('Cambió registro.html: revisar unificar.mjs');
const propio = t => t.replace(/location\.href = 'redsocial\.html'/g, 'location.href = location.pathname');

const cabeza = red.slice(0, red.indexOf('</head>')).replace('<link rel="stylesheet" href="estilos.css">', () => '<style>\n' + f('estilos.css') + '</style>');
const salida = `${cabeza}</head>
<body>
${pagina('red', red)}
${pagina('registro', reg)}
${js(`// ── Configuración: config.js, si existe al lado, la reemplaza ──\n${f('config.js')}`)}
<script src="config.js" onerror="void 0"></script>
${js(`window.RED_PAGINA = new URLSearchParams(location.search).get('pagina') === 'registro' ? 'registro' : 'red';\ndocument.body.prepend(document.getElementById('pag-' + window.RED_PAGINA).content);`)}
${js(`// ── Modo demostración ──\nwindow.RED_CARGAR_DEMO = () => {\n${f('demo.js')}\n};`)}
${js(propio(comun))}
${js(`// ── Registro e ingreso ──\nif (window.RED_PAGINA === 'registro') {\n${registro}\n}`)}
${js(`// ── Red social ──\nif (window.RED_PAGINA === 'red') {\n${propio(enlaces(guion(red)))}\n}`)}
</body>
</html>
`;
mkdirSync(new URL('../unico/', import.meta.url), { recursive: true });
writeFileSync(new URL('../unico/redsocial.html', import.meta.url), salida);
console.log('unico/redsocial.html', Math.round(salida.length / 1024) + ' KB');
