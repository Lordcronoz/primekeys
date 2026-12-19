# PrimeKeys email system (zero-budget)

Transactional email runs on Resend's free tier: **3,000 emails/month,
100/day, 1 verified domain**. That is plenty for event-driven mail at
current scale. Sends are capped in code where a loop could burn the
quota (renewal cron: max 80/run).

## What sends, and when

| Email | Trigger | Code |
|---|---|---|
| Order confirmation / invoice | Order created (UPI/Wise/PayPal) | `sendOrderConfirmation` |
| Admin new-order alert | Same | `sendNewOrderAlert` |
| Cart confirmation + admin alert | Cart checkout | `sendCartOrderConfirmation` |
| Payment details received | Customer submits UTR | `sendPaymentSubmitted` |
| Credentials delivered | Admin activates order | `sendCredentials` |
| **New sign-in alert** | Successful sign-in (email/Google/Microsoft) | `sendSignInAlert` via `/api/security/signin-alert` |
| Support ticket received | Ticket created | `sendTicketReceived` |
| Renewal reminder | Daily cron, expiry within 3 days | `sendRenewalReminder` via `/api/cron/renewal-reminders` |

Anti-abuse: sign-in and ticket emails only ever go to the verified
account email from the ID token (never an address in the request body),
public routes are rate-limited, and renewal reminders dedupe per expiry
cycle. No bulk/marketing mail is sent from this system.

## Free setup checklist (one-time, ~15 minutes)

1. **Resend domain**: Resend dashboard → Domains → add `primekeys.app`.
   It shows DNS records (SPF TXT, DKIM CNAMEs, optional DMARC). Add them
   exactly as shown at your DNS host (Cloudflare free or registrar).
   Wait for "Verified". Until then, mail from `noreply@primekeys.app`
   may fail or land in spam.
2. **DMARC** (free, important): add a TXT record at `_dmarc.primekeys.app`:
   `v=DMARC1; p=none; rua=mailto:admin@primekeys.app`
   After a week of clean reports, tighten to `p=quarantine`.
3. **Vercel env vars** (free): `RESEND_API_KEY`, `RESEND_FROM`
   (e.g. `PrimeKeys <noreply@primekeys.app>`), `ADMIN_EMAIL`,
   `CRON_SECRET` (any long random string; Vercel Cron sends it
   automatically as a Bearer token).
4. **Sender domain consistency**: older templates send from
   `noreply@primekeys.in` while the site is primekeys.app. Verify
   whichever domain you keep in Resend, or set `RESEND_FROM` and update
   the old `FROM` constant in `lib/backend/resend.ts` to match.
5. **Test**: sign in with a test account and confirm the sign-in alert
   arrives and is not in spam. Check Resend dashboard → Emails for
   delivery/bounce status.

## Free-tier limits to remember

- Resend free: 100 emails/day. If orders grow past that, the first
  paid step is Resend Pro — not needed now.
- Vercel Hobby cron: daily runs only, which is all renewals need.
- Never send marketing blasts from the transactional domain; it risks
  the domain's reputation and the free quota.
