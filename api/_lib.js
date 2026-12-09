// Shared helpers for the MedWoRx site's Vercel functions.
// Storage: Upstash Redis (Vercel → Storage → Upstash for Redis, connected to this project).
// Admin sign-in: ADMIN_PASSWORD environment variable; a signed cookie keeps the admin
// signed in for 12 hours. Changing ADMIN_PASSWORD (or SESSION_SECRET) signs the admin out.
const RURL = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const RTOK = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
export const hasStore = () => !!(RURL() && RTOK());
export const hasAdmin = () => !!process.env.ADMIN_PASSWORD;

export async function redis(...cmd) {
  const r = await fetch(RURL(), {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + RTOK(), 'content-type': 'application/json' },
    body: JSON.stringify(cmd),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error('store: ' + (j.error || r.status));
  return j.result;
}

export const json = (body, status = 200, cookies = []) => {
  const h = new Headers({ 'content-type': 'application/json', 'cache-control': 'no-store' });
  cookies.forEach(c => h.append('set-cookie', c));
  return new Response(JSON.stringify(body), { status, headers: h });
};

const enc = new TextEncoder();
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function hmac(key, msg) {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign('HMAC', k, enc.encode(msg)));
}
export function same(a, b) {
  a = String(a || ''); b = String(b || '');
  if (!a || !b || a.length !== b.length) return false;
  let x = 0;
  for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
}
const secret = () => (process.env.SESSION_SECRET || '') + '|admin|' + (process.env.ADMIN_PASSWORD || '');

export const COOKIE = 'mw_admin';
export const HOURS = 12;
export async function makeToken() {
  const exp = Date.now() + HOURS * 3600e3;
  return exp + '.' + (await hmac(secret(), 'a|' + exp));
}
export function readCookie(req, name) {
  const m = (req.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? decodeURIComponent(m[1]) : '';
}
export async function isAdmin(req) {
  if (!hasAdmin()) return false;
  const t = readCookie(req, COOKIE), i = t.indexOf('.');
  if (i < 1) return false;
  const exp = +t.slice(0, i);
  if (!(exp > Date.now())) return false;
  return same(t.slice(i + 1), await hmac(secret(), 'a|' + exp));
}
export const cookie = (name, value, hours) =>
  `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${Math.max(0, Math.round(hours * 3600))}`;
export const ip = req => (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
