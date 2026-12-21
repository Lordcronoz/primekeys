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
| **Password reset code (OTP)** | Forgot password on `/auth` | `sendPasswordResetOtp` via `/api/security/password-reset/request` |
| **Password changed** | OTP reset completed | `sendPasswordChanged` via `/api/security/password-reset/verify` |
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
   `CRON_SECRET` (a random string of at least 32 characters; the cron
   route rejects shorter secrets, and Vercel Cron sends it
   automatically as a Bearer token), `FIREBASE_SERVICE_ACCOUNT`
   (the full service-account JSON, needed for OTP password reset),
   and `PASSWORD_RESET_OTP_SECRET` (any long random string, at least
   32 characters; if unset it falls back to `ADMIN_SECRET`).
4. **Sender domain consistency**: older templates send from
   `noreply@primekeys.in` while the site is primekeys.app. Verify
   whichever domain you keep in Resend, or set `RESEND_FROM` and update
   the old `FROM` constant in `lib/backend/resend.ts` to match.
5. **Test**: sign in with a test account and confirm the sign-in alert
   arrives and is not in spam. Check Resend dashboard → Emails for
   delivery/bounce status.

## Free-tier limits to remember

- Resend free: 100 emails/day. If orders grow past that, the first
  paid step is Resend Pro, not needed now.
- Vercel Hobby cron: daily runs only, which is all renewals need.
- Never send marketing blasts from the transactional domain; it risks
  the domain's reputation and the free quota.

## Password reset is OTP, not Firebase email

Forgot-password no longer uses Firebase's hosted reset email or page
(no `noreply@primekeys-ops.firebaseapp.com`, no firebaseapp.com page).
The customer gets a 6-digit code from PrimeKeys by email, enters it
with a new password on primekeys.app itself, and the password is reset
server-side. Codes expire in 10 minutes, allow 5 attempts, one active
code per account, 60-second resend cooldown, max 5 sends per account
per hour. Only an HMAC hash of the code is stored, in the
`passwordResetOtps` Firestore collection (Admin SDK only; client
access is denied by the default-deny rules). A password-changed alert
email is sent after every reset and all sessions are revoked.

Interim option if OTP env vars are not set yet: in Firebase Console,
Authentication, Templates, you can rename the sender and subject of
the old reset email, but it still comes from a firebaseapp.com address
and opens a Firebase page. The OTP flow above is the real fix; it
fails safe with a WhatsApp-help message until the env vars exist.

## Wise webhook

`/api/wise-webhook` verifies Wise's RSA-SHA256 signature
(`X-Signature-SHA256`, base64, over the raw request body) before
parsing anything, and fails closed on any bad or missing signature.
No Vercel variable is needed: Wise publishes its production webhook
public key in its own documentation, and that key is embedded as
the default in `apps/web/src/lib/backend/wiseWebhook.ts` (source:
docs.wise.com/guides/developer/webhooks/event-handling, verified
2026-12-21). It is a public key, not a secret, so there is nothing
for Aaron to set or rotate. `WISE_WEBHOOK_PUBLIC_KEY` remains an
optional override only, for example the Wise sandbox key in a test
environment (PEM format, literal `\n` escapes accepted). The old
`WISE_WEBHOOK_SECRET` variable is not used by the web app and can be
removed. PayPal is the main payment method and Wise is the backup
option; the webhook is log-only for now and does not change order
state.
