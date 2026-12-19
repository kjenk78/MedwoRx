export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const url = new URL(process.env.OPTIMANTRA_BOOKING_URL);
    if (url.origin !== 'https://www.optimantra.com') throw new Error('Invalid booking destination');
    res.statusCode = 302;
    res.setHeader('Location', url.href);
    return res.end();
  } catch {
    res.statusCode = 302;
    res.setHeader('Location', '/contact#contact-form');
    return res.end();
  }
}
