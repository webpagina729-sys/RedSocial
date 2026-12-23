// Modo demostración: corre el MISMO servidor dentro del navegador, con una
// base inventada que se guarda solo en este dispositivo.
// Se empaqueta en publico/demo.js con:  npm run demo
import worker from './redsocial_worker.js';
import { base, dependenciasDemo } from './demo_datos.js';

const K = 'red_demo_v5';
let e = null;
try { e = JSON.parse(localStorage.getItem(K)); } catch (_) {}
if (!e || !e.bd) e = { bd: structuredClone(base), uid: null, correos: {}, conClave: {}, nombres: {} };
const guardar = () => { try { localStorage.setItem(K, JSON.stringify(e)); } catch (_) {} };
guardar();
const bd = worker._interno.bdMemoria(e.bd, x => { e.bd = x; guardar(); });
const app = worker._interno.crearApp(dependenciasDemo(bd, { PANEL_ADMIN_KEY: 'demo' }));
const persona = uid => (uid ? { uid, email: Object.keys(e.correos).find(c => e.correos[c] === uid) || uid + '@ejemplo.com', displayName: e.nombres[uid] || '' } : null);
const fijar = uid => { e.uid = uid; guardar(); window.RED.auth.usuario = persona(uid); return window.RED.auth.usuario; };
const mal = t => { throw new Error(t); };

window.RED_DEMO = {
  pedir: (url, init) => app.atender(new Request(url, init)),
  reiniciar() { try { localStorage.removeItem(K); } catch (_) {} },
  async aprobar(id) { const d = await bd.leer('pedidosRed/' + id); await bd.guardar(`usuarios/${d.vendedorUid}/pedidos/${d.pedidoId}`, { estado: 'entregado' }); },
  auth: {
    async iniciar() { window.RED.auth.usuario = persona(e.uid); },
    token: async () => 'demo:' + e.uid,
    tieneContrasena: () => !!e.conClave[e.uid],
    async google() { e.nombres.demo_google = 'Camila Torres'; e.correos['camila@ejemplo.com'] = 'demo_google'; const nueva = !e.vista; e.vista = true; fijar('demo_google'); return nueva; },
    // La demostración no guarda ninguna contraseña.
    async entrar(m) { const uid = e.correos[m.toLowerCase()]; return uid ? fijar(uid) : mal('El correo o la contraseña no coinciden.'); },
    async registrar(m) { m = m.toLowerCase(); if (e.correos[m]) mal('Ese correo ya tiene una cuenta. Iniciá sesión.'); const uid = 'demo_' + Math.random().toString(36).slice(2, 10); e.correos[m] = uid; e.conClave[uid] = true; return fijar(uid); },
    async recuperar() {},
    async crearContrasena() { e.conClave[e.uid] = true; guardar(); },
    async cambiarContrasena() {},
    async salir() { fijar(null); },
    async borrar() { for (const c in e.correos) if (e.correos[c] === e.uid) delete e.correos[c]; fijar(null); },
    async ejemplo(uid) { e.conClave[uid] = true; return fijar(uid); },
  },
};
