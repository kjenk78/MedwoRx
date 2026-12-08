# MedWoRx Weight Management website

Static site for Vercel. Pages: / , /services , /faq , /contact (same addresses as the old Wix site).

## Change where "Book an appointment" goes
Edit `vercel.json` → the `/book` line (and `/questions` for the "Have questions?" buttons). Every button on the site uses these two, so it's a one-line change.
**Before moving the domain off Wix**, point `/book` and `/questions` at your new scheduler (for example your OptiMantra booking link), because the Wix booking pages stop working when Wix no longer hosts the domain.

## Contact form (Vercel → Settings → Environment Variables, then Redeploy)
- `RESEND_API_KEY` – Resend API key
- `CONTACT_TO` – inbox that receives messages (comma-separate several)
- `CONTACT_FROM` – sender on a Resend-verified domain, e.g. `MedWoRx Website <website@medworxweightloss.com>`
