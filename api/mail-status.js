// No message data, authentication or user-controlled redirects on the website.
export default function handler(req,res) {
  res.setHeader('Cache-Control','private, no-store');
  if(req.method !== 'GET') return res.status(405).end();
  const provider = process.env.MEDWORX_MAIL_PROVIDER;
  const enabled = process.env.MEDWORX_MAIL_READY === 'true' &&
    ['self-hosted','namecheap'].includes(provider);
  return res.status(200).json({provider: enabled ? provider : null});
}
