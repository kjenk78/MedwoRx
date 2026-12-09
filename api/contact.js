// Contact form → email through Resend.
// Environment variables: RESEND_API_KEY, CONTACT_TO (comma-separate several), CONTACT_FROM.
export const config = { runtime: 'edge' };
import { json } from './_lib.js';

const clean = (v, n) => String(v || '').trim().slice(0, n);
const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export default async function handler(req) {
  if (req.method !== 'POST') return json({ ok: false }, 405);
  let b = {};
  try { b = await req.json(); } catch (e) {}
  if (b.website) return json({ ok: true }); // hidden spam trap
  const name = clean([b.first, b.last].filter(Boolean).join(' ') || b.name, 100), email = clean(b.email, 200), phone = clean(b.phone, 40), message = clean(b.message, 4000);
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message) return json({ ok: false, error: 'fields' }, 400);
  const key = process.env.RESEND_API_KEY, to = process.env.CONTACT_TO, from = process.env.CONTACT_FROM;
  if (!key || !to || !from) return json({ ok: false, error: 'setup' }, 503);
  const lines = [['Name', name], ['Email', email], ['Phone', phone || '—'], ['Message', message]];
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + key, 'content-type': 'application/json' },
    body: JSON.stringify({
      from, to: to.split(',').map(s => s.trim()).filter(Boolean), reply_to: email,
      subject: 'Website message from ' + name,
      text: lines.map(([k, v]) => k + ': ' + v).join('\n'),
      html: lines.map(([k, v]) => `<p><b>${k}:</b><br>${esc(v).replace(/\n/g, '<br>')}</p>`).join(''),
    }),
  });
  return r.ok ? json({ ok: true }) : json({ ok: false, error: 'send' }, 502);
}
