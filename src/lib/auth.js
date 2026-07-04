/* ============================================================
   AUTH — admin session hardening
   ------------------------------------------------------------
   Login exchanges the ADMIN_TOKEN for an HttpOnly, Secure,
   SameSite=Strict signed-session cookie (HMAC-SHA256 over an
   expiry, keyed by ADMIN_TOKEN — stateless, no sessions table).
   Login is rate-limited per IP via D1. requireAdmin() accepts a
   valid cookie OR a Bearer token (the latter keeps curl/API +
   automation working, and is a lockout-proof fallback).
   ============================================================ */

const DAY = 86400000;
const SESSION_TTL = 7 * DAY;
const MAX_FAILS = 8;          // per IP
const FAIL_WINDOW = 15 * 60000; // 15 min

export function json(obj, status = 200, headers = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers },
  });
}

export function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function hmacHex(secret, msg) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(msg));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function makeSession(env) {
  const exp = Date.now() + SESSION_TTL;
  const sig = await hmacHex(env.ADMIN_TOKEN, 'v1:' + exp);
  return exp + '.' + sig;
}

async function validSession(env, value) {
  if (!value || !env.ADMIN_TOKEN) return false;
  const dot = value.indexOf('.');
  if (dot < 1) return false;
  const exp = Number(value.slice(0, dot));
  const sig = value.slice(dot + 1);
  if (!exp || exp < Date.now()) return false;
  const expect = await hmacHex(env.ADMIN_TOKEN, 'v1:' + exp);
  return safeEqual(sig, expect);
}

function getCookie(request, name) {
  const h = request.headers.get('cookie') || '';
  const m = h.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? decodeURIComponent(m[1]) : '';
}

function cookieHeader(value, maxAgeSec) {
  return `gd_sess=${value}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAgeSec}`;
}

/* ---------- Cloudflare Access SSO (validate the edge-injected JWT) ---------- */
let JWKS_CACHE = { keys: null, at: 0 };
async function getJwks(env) {
  const now = Date.now();
  if (JWKS_CACHE.keys && now - JWKS_CACHE.at < 3600000) return JWKS_CACHE.keys;
  try {
    const r = await fetch('https://' + env.ACCESS_TEAM_DOMAIN + '/cdn-cgi/access/certs');
    if (!r.ok) return JWKS_CACHE.keys || [];
    const j = await r.json();
    JWKS_CACHE = { keys: j.keys || [], at: now };
    return JWKS_CACHE.keys;
  } catch (e) { return JWKS_CACHE.keys || []; }
}
function b64urlBytes(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
  const bin = atob(s); const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return arr;
}
function b64urlJson(s) { return JSON.parse(new TextDecoder().decode(b64urlBytes(s))); }

// Returns the authenticated email if a valid Access JWT is present, else null.
async function verifyAccessJwt(env, request) {
  if (!env.ACCESS_AUD || !env.ACCESS_TEAM_DOMAIN) return null;
  const token = request.headers.get('cf-access-jwt-assertion');
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  let header, payload;
  try { header = b64urlJson(parts[0]); payload = b64urlJson(parts[1]); } catch (e) { return null; }
  const auds = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!auds.includes(env.ACCESS_AUD)) return null;
  if (payload.iss !== 'https://' + env.ACCESS_TEAM_DOMAIN) return null;
  const now = Math.floor(Date.now() / 1000);
  if (payload.exp && payload.exp < now) return null;
  if (payload.nbf && payload.nbf > now + 60) return null;
  const jwk = (await getJwks(env)).find((k) => k.kid === header.kid);
  if (!jwk) return null;
  let key;
  try {
    key = await crypto.subtle.importKey('jwk', { kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  } catch (e) { return null; }
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64urlBytes(parts[2]),
    new TextEncoder().encode(parts[0] + '.' + parts[1]));
  return ok ? (payload.email || 'access-user') : null;
}

/* Returns a Response if NOT authorized, else null. Auth order:
   (1) Cloudflare Access JWT (SSO) — Access already enforced the email policy,
   (2) app HttpOnly session cookie, (3) Bearer ADMIN_TOKEN (curl/API + fallback). */
export async function requireAdmin(env, request) {
  if (!env.ADMIN_TOKEN) return json({ error: 'admin_not_configured' }, 503);
  try { if (await verifyAccessJwt(env, request)) return null; } catch (e) {}
  const c = getCookie(request, 'gd_sess');
  if (c && await validSession(env, c)) return null;
  const tok = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (tok && safeEqual(tok, env.ADMIN_TOKEN)) return null;
  return json({ error: 'unauthorized' }, 401);
}

/* ---------- login rate limiting (D1, defensive) ---------- */
async function tooMany(env, ip) {
  if (!env.DB) return false;
  try {
    const r = await env.DB.prepare('SELECT COUNT(*) c FROM login_attempts WHERE ip=? AND ts>?').bind(ip, Date.now() - FAIL_WINDOW).first();
    return !!(r && r.c >= MAX_FAILS);
  } catch (e) { return false; }
}
async function recordFail(env, ip) {
  if (!env.DB) return;
  try { await env.DB.prepare('INSERT INTO login_attempts (ip,ts) VALUES (?,?)').bind(ip, Date.now()).run(); } catch (e) {}
}
async function clearFails(env, ip) {
  if (!env.DB) return;
  try { await env.DB.prepare('DELETE FROM login_attempts WHERE ip=?').bind(ip).run(); } catch (e) {}
}

/* POST /api/admin/login  { token } -> sets HttpOnly session cookie */
export async function onLogin({ request, env }) {
  if (!env.ADMIN_TOKEN) return json({ error: 'admin_not_configured' }, 503);
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  if (await tooMany(env, ip)) return json({ error: 'rate_limited', retryAfter: '15m' }, 429);
  const body = await request.json().catch(() => ({}));
  if (!body.token || !safeEqual(String(body.token), env.ADMIN_TOKEN)) {
    await recordFail(env, ip);
    return json({ error: 'unauthorized' }, 401);
  }
  await clearFails(env, ip);
  const sess = await makeSession(env);
  return json({ ok: true }, 200, { 'set-cookie': cookieHeader(sess, SESSION_TTL / 1000) });
}

/* POST /api/admin/logout -> clears cookie */
export async function onLogout() {
  return json({ ok: true }, 200, { 'set-cookie': cookieHeader('', 0) });
}

/* Generic per-IP rate limit for public write endpoints. Records a hit;
   returns true if the caller is OVER the limit in the window. Defensive
   (no DB -> never limits). */
export async function rateLimited(env, bucket, ip, max, windowMs) {
  if (!env.DB) return false;
  try {
    const since = Date.now() - windowMs;
    const r = await env.DB.prepare('SELECT COUNT(*) c FROM rate_hits WHERE bucket=? AND ip=? AND ts>?').bind(bucket, ip, since).first();
    if (r && r.c >= max) return true;
    await env.DB.prepare('INSERT INTO rate_hits (bucket,ip,ts) VALUES (?,?,?)').bind(bucket, ip, Date.now()).run();
    return false;
  } catch (e) { return false; }
}
