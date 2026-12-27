// publico/redsocial.html ya es un solo archivo: estilos, funciones, registro
// (?pagina=registro) y demostración adentro. Se edita directamente.
//
// Este script solo renueva la demostración que va adentro, para que use la
// misma lógica que el servidor actual (src/). Correrlo cada vez que cambie
// algo en src/:
//   npm run unico   →   actualiza la demostración dentro de publico/redsocial.html
//                       y arma unico/redsocialworker.js (el Worker en un archivo)
import { readFileSync as leer, writeFileSync } from 'node:fs';
const ruta = new URL('../publico/redsocial.html', import.meta.url);
const html = leer(ruta, 'utf8');
const demo = leer(new URL('../publico/demo.js', import.meta.url), 'utf8').replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const desde = 'window.RED_CARGAR_DEMO = () => {\n', hasta = '\n};\n</script>';
const i = html.indexOf(desde), j = i < 0 ? -1 : html.indexOf(hasta, i);
if (i < 0 || j < 0 || html.indexOf(desde, i + 1) >= 0) throw new Error('No encontré la demostración dentro de redsocial.html: revisar unificar.mjs');
const salida = html.slice(0, i + desde.length) + demo + html.slice(j);
writeFileSync(ruta, salida);
console.log('publico/redsocial.html: demostración actualizada,', Math.round(salida.length / 1024) + ' KB');
