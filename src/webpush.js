
const te = new TextEncoder();

export const b64u = {
  enc(buf) {
    const b = new Uint8Array(buf); let s = '';
    for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  },
  dec(s) {
    s = String(s || '').replace(/-/g, '+').replace(/_/g, '/');
    s += '='.repeat((4 - (s.length % 4)) % 4);
    const bin = atob(s), out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  },
};

const unir = (...partes) => {
  const total = partes.reduce((n, p) => n + p.length, 0), out = new Uint8Array(total);
  let i = 0; for (const p of partes) { out.set(p, i); i += p.length; }
  return out;
};

async function hkdf(sal, ikm, info, largo) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info }, k, largo * 8));
}

export async function firmaVapid(endpoint, publica, privada, contacto) {
  const pub = b64u.dec(publica);
  if (pub.length !== 65) throw new Error('VAPID_PUBLIC_KEY inválida');
  const jwk = { kty: 'EC', crv: 'P-256', d: privada, x: b64u.enc(pub.slice(1, 33)), y: b64u.enc(pub.slice(33, 65)), ext: true };
  const clave = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const cab = b64u.enc(te.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const cuerpo = b64u.enc(te.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: contacto || 'mailto:soporte@revendeways.shop' })));
  const firma = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, clave, te.encode(`${cab}.${cuerpo}`));
  return `vapid t=${cab}.${cuerpo}.${b64u.enc(firma)}, k=${publica}`;
}

export async function cifrar(texto, p256dh, auth) {
  const ua = b64u.dec(p256dh), secreto = b64u.dec(auth);
  if (ua.length !== 65 || secreto.length < 16) throw new Error('Suscripción inválida');
  const efimera = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', efimera.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const compartido = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, efimera.privateKey, 256));
  const ikm = await hkdf(secreto, compartido, unir(te.encode('WebPush: info\0'), ua, asPub), 32);
  const sal = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(sal, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(sal, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const clave = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const plano = unir(te.encode(texto), new Uint8Array([2]));
  const cifrado = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, clave, plano));
  const rs = new Uint8Array([0, 0, 16, 0]);
  return unir(sal, rs, new Uint8Array([65]), asPub, cifrado);
}

const SERVICIOS = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/, /^web\.push\.apple\.com$/, /\.push\.apple\.com$/, /^android\.googleapis\.com$/];
export function endpointValido(endpoint) {
  try { const u = new URL(endpoint); return u.protocol === 'https:' && SERVICIOS.some(r => r.test(u.hostname)); } catch (_) { return false; }
}

export async function enviarPush(env, sub, datos, enviar = fetch) {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY || !endpointValido(sub.endpoint)) return 'error';
  try {
    const cuerpo = await cifrar(JSON.stringify(datos), sub.p256dh, sub.auth);
    const r = await enviar(sub.endpoint, {
      method: 'POST',
      headers: { Authorization: await firmaVapid(sub.endpoint, env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY, env.VAPID_CONTACTO),
        'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '86400', Urgency: 'high' },
      body: cuerpo,
    });
    if (r.status === 404 || r.status === 410) return 'vencida';
    return r.ok ? 'ok' : 'error';
  } catch (_) { return 'error'; }
}
