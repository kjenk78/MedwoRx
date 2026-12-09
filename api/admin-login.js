// GET: is this browser signed in as the administrator (and is storage set up)?
// POST {password}: sign in. DELETE: sign out.
import { json, isAdmin, hasAdmin, hasStore, redis, same, makeToken, cookie, COOKIE, HOURS, ip } from './_lib.js';

export const config = { runtime: 'edge' };

export default async function handler(req) {
  if (req.method === 'GET') return json({ admin: await isAdmin(req), configured: hasAdmin(), store: hasStore() });
  if (req.method === 'DELETE') return json({ ok: true }, 200, [cookie(COOKIE, '', 0)]);
  if (req.method !== 'POST') return json({ ok: false }, 405);
  if (!hasAdmin()) return json({ ok: false, error: 'setup' }, 503);

  // At most 10 attempts per 15 minutes from one address.
  if (hasStore()) {
    try {
      const k = 'mw:rl:' + ip(req);
      const n = await redis('INCR', k);
      if (n === 1) await redis('EXPIRE', k, 900);
      if (n > 10) return json({ ok: false, error: 'wait' }, 429);
    } catch (e) {}
  }
  let b = {};
  try { b = await req.json(); } catch (e) {}
  if (!same(b.password, process.env.ADMIN_PASSWORD)) return json({ ok: false, error: 'password' }, 401);
  return json({ ok: true }, 200, [cookie(COOKIE, await makeToken(), HOURS)]);
}
