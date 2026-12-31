# MedWoRx Weight Management website

Static site for Vercel. Pages: / , /services , /faq , /contact (same addresses as the old Wix site).

## Change where "Book an appointment" goes
Edit `vercel.json` → the `/book` line (and `/questions` for the "Have questions?" buttons). Every button on the site uses these two, so it's a one-line change.
**Before moving the domain off Wix**, point `/book` and `/questions` at your new scheduler (for example your OptiMantra booking link), because the Wix booking pages stop working when Wix no longer hosts the domain.

## Contact form (Vercel → Settings → Environment Variables, then Redeploy)
- `RESEND_API_KEY` – Resend API key
- `CONTACT_TO` – inbox that receives messages (comma-separate several)
- `CONTACT_FROM` – sender on a Resend-verified domain, e.g. `MedWoRx Website <website@medworxweightloss.com>`

## Announcements (pop-ups and banners)
Manage them at **/admin** (for example `https://www.medworxweightloss.com/admin`).
One-time setup in Vercel:
1. **Storage** tab → create an **Upstash for Redis** database (free plan) → connect it to this project.
2. **Settings → Environment Variables** → add `ADMIN_PASSWORD` (the admin sign-in password). Optional: `SESSION_SECRET` (any long random text).
3. Redeploy.

- **Pop-up**: a window shown about a second after the page opens, once per visitor (it shows again if you edit it). If several are live on a page, the newest one shows.
- **Banner**: a strip under the menu on the pages you choose; visitors can close it for their visit.
- Optional start and end dates switch announcements on and off automatically. Changes appear within about 30 seconds.
- Changing `ADMIN_PASSWORD` signs the administrator out everywhere.

## Employee access
The MedWoRx Employee footer button opens /employee. The clinic login remains available independently. No mail passwords, messages, privileges or provider API keys are handled by this website. The announcements login does not authorize mailbox administration.

Leave MEDWORX_MAIL_READY unset until the provider is ready. For self-hosting use MEDWORX_MAIL_PROVIDER=self-hosted (mail.medworxweightloss.com, mailcow admin at /admin/). For Namecheap use MEDWORX_MAIL_PROVIDER=namecheap (privateemail.com, Namecheap dashboard for administration). In either case set MEDWORX_MAIL_READY=true and redeploy only after acceptance testing. Unset the flag and redeploy to hide email links. Hiding links does not disable accounts.

Before cutover, verify external delivery, SPF/DKIM/DMARC and rollback MX records. Verify each user has an individual account and MFA. Provision support@medworxweightloss.com separately. Require individual delegation, shared history and send-as permissions. Confirm access with an authorized test account and denial with a second account. Remove the first user's group membership and verify revocation without affecting their personal mailbox. For offboarding also disable login, revoke sessions/app passwords and retain clinic records. Never share a support password. Confirm vendor agreements and privacy controls before using patient information. No changes to contact form routing.

Run node --test tests/employee-mail.test.mjs
