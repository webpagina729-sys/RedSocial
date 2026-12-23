// ═══════════════════════════════════════════════════════════════
// CONFIGURACIÓN DE LA RED SOCIAL
// ---------------------------------------------------------------
// demo: true  → funciona sola, con datos inventados y sin conexión.
// demo: false → usa Firebase y el servidor real.
// ═══════════════════════════════════════════════════════════════
window.RED_CONFIG = {
  demo: false,

  nombre: 'Revende Ways',
  // Worker de la red social. Las páginas pueden estar en ese mismo Worker o en otro dominio.
  api: 'https://redsocialworker.tuweb.workers.dev',

  // Copiado de perfil.html (mismo bloque "firebaseConfig").
  firebase: {
    apiKey: 'AIzaSyBRzd3HXbY6xIBIBNkzATo70kredodhKwc',
    authDomain: 'revende-weys.firebaseapp.com',
    projectId: 'revende-weys',
    appId: '1:606182275212:web:69089eb56f10b8a02063a9',
  },

  urlTerminos: 'https://terminosclientes.tuweb.workers.dev/',
  urlRevendeWays: 'https://revendeways.shop',
  // Cambiarla cada vez que cambien los textos legales.
  versionLegal: '2026-12',
};
