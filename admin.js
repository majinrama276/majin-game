// Majin Game · mode admin (Majin & Haz) et boîte à idées chiffrée.
// - Le code admin n'est jamais stocké : il sert seulement à déchiffrer la clé privée (voir admin-keys.js).
// - Les ordres admin (exclure, arrêter, donner des écus…) sont signés : l'hôte de la partie vérifie la signature.
// - Les idées sont chiffrées avec la clé publique des admins : seuls eux peuvent les lire.
(function () {
const KEYS = typeof module !== 'undefined' && module.exports ? require('./admin-keys.js') : (typeof ADMIN_KEYS !== 'undefined' ? ADMIN_KEYS : window.ADMIN_KEYS);
const C = () => globalThis.crypto && globalThis.crypto.subtle;
const enc = new TextEncoder(), dec = new TextDecoder();
const toB64 = u => { u = new Uint8Array(u); let s = ''; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); };
const fromB64 = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
const ECDSA = { name: 'ECDSA', namedCurve: 'P-256' }, ECDH = { name: 'ECDH', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', hash: 'SHA-256' };
let verifyKey = null;

// Déverrouille le mode admin avec un code : renvoie { who, jwk } ou null
async function unlock(code) {
  code = String(code || '').trim();
  if (!code || !C()) return null;
  const base = await C().importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveKey']);
  for (const L of KEYS.locks) {
    try {
      const key = await C().deriveKey({ name: 'PBKDF2', salt: fromB64(L.salt), iterations: KEYS.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      const plain = await C().decrypt({ name: 'AES-GCM', iv: fromB64(L.iv), additionalData: enc.encode(L.who) }, key, fromB64(L.data));
      return { who: L.who, jwk: JSON.parse(dec.decode(plain)) };
    } catch (e) { /* mauvais code pour ce compte */ }
  }
  return null;
}
// Signe un ordre admin
async function sign(session, cmd) {
  const k = await C().importKey('jwk', session.jwk.sign, ECDSA, false, ['sign']);
  const body = JSON.stringify({ ...cmd, who: session.who, ts: Date.now(), n: Math.random().toString(36).slice(2, 10) });
  return { body, sig: toB64(await C().sign(SIG, k, enc.encode(body))) };
}
// Vérifie un ordre admin (côté hôte) : renvoie l'ordre ou null
const seen = new Set();
async function verify(m, code) {
  try {
    if (!m || typeof m.body !== 'string' || typeof m.sig !== 'string' || m.body.length > 600 || !C()) return null;
    verifyKey = verifyKey || await C().importKey('jwk', KEYS.pub.sign, ECDSA, false, ['verify']);
    if (!await C().verify(SIG, verifyKey, fromB64(m.sig), enc.encode(m.body))) return null;
    const c = JSON.parse(m.body);
    if (c.room !== code || Math.abs(Date.now() - c.ts) > 120000 || seen.has(m.sig)) return null;
    seen.add(m.sig); if (seen.size > 500) seen.clear();
    return c;
  } catch (e) { return null; }
}
// Boîte à idées : chiffrement pour les admins (ECDH éphémère + AES-GCM)
async function seal(obj) {
  const pub = await C().importKey('jwk', KEYS.pub.enc, ECDH, false, []);
  const eph = await C().generateKey(ECDH, true, ['deriveKey']);
  const key = await C().deriveKey({ name: 'ECDH', public: pub }, eph.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const d = await C().encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(obj)));
  const e = await C().exportKey('jwk', eph.publicKey);
  return { e: { x: e.x, y: e.y }, iv: toB64(iv), d: toB64(d) };
}
async function open(session, s) {
  try {
    const priv = await C().importKey('jwk', session.jwk.enc, ECDH, false, ['deriveKey']);
    const eph = await C().importKey('jwk', { kty: 'EC', crv: 'P-256', x: s.e.x, y: s.e.y, ext: true }, ECDH, false, []);
    const key = await C().deriveKey({ name: 'ECDH', public: eph }, priv, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    return JSON.parse(dec.decode(await C().decrypt({ name: 'AES-GCM', iv: fromB64(s.iv) }, key, fromB64(s.d))));
  } catch (e) { return null; }
}
const api = { unlock, sign, verify, seal, open };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.MajinAdmin = api;
})();
