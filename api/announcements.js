// Announcements shown on the public site.
//   GET  ?page=home|services|faq|contact  → the live banners and pop-ups for that page (everyone)
//   GET  ?all=1                            → every announcement (administrator only)
//   POST {action:'save', item} | {action:'delete', id}   (administrator only)
// kind: 'banner' (strip under the header) or 'popup' (window shown once per visitor until changed).
import { json, isAdmin, hasStore, redis } from './_lib.js';

export const config = { runtime: 'edge' };

const KEY = 'mw:announcements';
const PAGES = ['home', 'services', 'faq', 'contact'];
const STYLES = ['red', 'blue', 'navy'];
const clean = (v, n) => String(v || '').trim().replace(/\s+/g, ' ').slice(0, n);
const cleanText = (v, n) => String(v || '').trim().replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').slice(0, n);
// Buttons may link to a page on this site (/book, /services…), a web address, a phone number or an email.
const cleanLink = v => {
  const s = String(v || '').trim().slice(0, 600);
  if (!s) return '';
  if (/^\/(?!\/)/.test(s) || /^(https?:|tel:|mailto:)/i.test(s)) return s;
  if (/^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(s)) return 'https://' + s;
  return '';
};
const live = (a, now) => a.on && (!a.start || now >= a.start) && (!a.end || now <= a.end);

async function all() {
  const v = await redis('GET', KEY);
  const a = v ? JSON.parse(v) : [];
  return Array.isArray(a) ? a : [];
}

export default async function handler(req) {
  const url = new URL(req.url);
  if (req.method === 'GET' && !url.searchParams.get('all')) {
    if (!hasStore()) return json({ ok: true, banners: [], popup: null });
    try {
      const page = url.searchParams.get('page');
      const now = Date.now();
      const list = (await all()).filter(a => live(a, now) && (a.pages.includes('all') || a.pages.includes(page)));
      const pub = a => ({ id: a.id, v: a.updated, title: a.title, text: a.text, btn: a.btn, link: a.link, style: a.style });
      const popup = list.filter(a => a.kind === 'popup').sort((x, y) => y.updated - x.updated)[0];
      return new Response(JSON.stringify({ ok: true, banners: list.filter(a => a.kind === 'banner').map(pub), popup: popup ? pub(popup) : null }), {
        headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=0, s-maxage=30, stale-while-revalidate=60' },
      });
    } catch (e) {
      return json({ ok: true, banners: [], popup: null });
    }
  }

  if (!(await isAdmin(req))) return json({ ok: false, error: 'admin' }, 401);
  if (!hasStore()) return json({ ok: false, error: 'store' }, 503);
  try {
    if (req.method === 'GET') return json({ ok: true, all: await all() });
    if (req.method !== 'POST') return json({ ok: false }, 405);
    let b = {};
    try { b = await req.json(); } catch (e) {}
    let list = await all();
    if (b.action === 'delete') {
      list = list.filter(a => a.id !== b.id);
    } else if (b.action === 'save') {
      const i = b.item || {};
      const text = cleanText(i.text, 600);
      if (!text) return json({ ok: false, error: 'text' }, 400);
      const pages = Array.isArray(i.pages) ? i.pages.filter(p => p === 'all' || PAGES.includes(p)) : [];
      const start = +i.start || 0, end = +i.end || 0;
      if (start && end && end <= start) return json({ ok: false, error: 'dates' }, 400);
      const link = cleanLink(i.link);
      if (i.link && !link) return json({ ok: false, error: 'link' }, 400);
      const old = list.find(a => a.id === i.id);
      const item = {
        id: old ? old.id : crypto.randomUUID(),
        kind: i.kind === 'popup' ? 'popup' : 'banner',
        title: clean(i.title, 80),
        text,
        btn: link ? clean(i.btn, 40) || 'Learn more' : '',
        link,
        style: STYLES.includes(i.style) ? i.style : 'red',
        pages: pages.includes('all') || !pages.length ? ['all'] : pages,
        start, end,
        on: i.on !== false,
        created: old ? old.created : Date.now(),
        updated: Date.now(),
      };
      list = old ? list.map(a => (a.id === item.id ? item : a)) : [item, ...list];
    } else if (b.action === 'toggle') {
      list = list.map(a => (a.id === b.id ? { ...a, on: !a.on, updated: a.on ? a.updated : Date.now() } : a));
    } else {
      return json({ ok: false }, 400);
    }
    await redis('SET', KEY, JSON.stringify(list.slice(0, 100)));
    return json({ ok: true, all: list });
  } catch (e) {
    return json({ ok: false, error: 'store' }, 500);
  }
}
