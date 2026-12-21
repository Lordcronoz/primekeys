# PrimeKeys go-live checklist for PR #3

One ordered list, so nothing is scattered across chat messages.
Tick things off in this order. Nothing here needs a paid plan.
Never paste a secret value into chat, git, or Firestore. Secrets go
only into Vercel, and a copy of the encryption key goes in a password
manager.

## Already done

- [x] New site live on primekeys.app from PR #2 (2026-12-19).
- [x] `RESEND_FROM` and `PASSWORD_RESET_OTP_SECRET` added in Vercel
  (Aaron confirmed 2026-12-19).
- [x] Resend sending DNS for primekeys.app checked present: DKIM, SPF,
  feedback MX, DMARC (2026-12-19).
- [x] PR #3 preview built: sister companies ("More from us"), order
  tracking, security fixes, customer data protection. Preview only
  until Aaron approves the merge.
- [x] `FIREBASE_SERVICE_ACCOUNT` replaced with the full
  service-account JSON and the OTP password reset verified working
  end to end on primekeys.app (2026-12-21).
- [x] `CUSTOMER_DATA_ENCRYPTION_KEY` added in Vercel (2026-12-21).
  Keep the password-manager copy safe: losing this key loses stored
  credentials and encrypted backups. See DATA.md.
- [x] `CRON_SECRET` added in Vercel (2026-12-21).
- [x] `NEXT_PUBLIC_DEV_BYPASS` confirmed absent from Vercel
  Production and Preview (checked 2026-12-21).
- [x] No Wise step: PayPal is the main payment method and Wise stays
  as the backup option. Wise's published production webhook public
  key is embedded in the code, so there is no
  `WISE_WEBHOOK_PUBLIC_KEY` to set. See EMAIL.md.
- [x] No WhatsApp API step: WhatsApp stays manual, so there is no
  provider account or API key to set or rotate. Saving any admin
  setting after merge deletes the legacy key copy from Firestore.

## Before merging PR #3 (Aaron, in Vercel)

- [ ] Tick **Preview** on `CUSTOMER_DATA_ENCRYPTION_KEY`,
  `PASSWORD_RESET_OTP_SECRET`, and `RESEND_FROM` in Vercel (all
  three are Production only right now), so preview testing works
  the same as production.
- [ ] Glance at the PR #3 preview: footer "More from us", a product
  page on mobile, the track order page, dark theme.

## Merge and first checks (together)

- [ ] Merge PR #3. Production redeploys and picks up the new variables.
- [ ] Re-test password reset on primekeys.app after the merge
  redeploy (already verified working 2026-12-21): the 6-digit code
  should arrive from PrimeKeys. Check spam before debugging.
- [ ] Test sign in and sign up, plus one wrong-password attempt.
- [ ] In admin Settings: run the credential migration check, then
  encrypt legacy records. Download the first encrypted backup and
  store it somewhere only Aaron controls.
- [ ] Save any admin setting once, so the legacy WhatsApp key copy in
  Firestore deletes itself.
- [ ] One small live test each: cart PayPal order, activation, track a
  real order, referral link end to end.

## Right after go-live

- [ ] Firebase Console, Firestore Rules: compare the live rules with
  the recommended `firestore.rules`, test as a customer and as team,
  then publish. This is the top security item.
- [ ] Turn on 2FA for Google, GitHub, and Vercel.
- [ ] Submit the sitemap in Google Search Console, then import the
  property into Bing Webmaster Tools. See SEO-PLAN.md.
- [ ] Decide the legacy Express `backend/` folder: if it is deployed
  anywhere, fix it or switch it off, then rotate secrets it held.
- [ ] Send Muse the live URLs and one-line descriptions for KAIDEX,
  TBD Studio, and S&M Holdings when they exist. One line each in
  `apps/web/src/lib/companies.ts` turns "Coming soon" into real links
  everywhere.

## Weekly, five minutes

- [ ] Download the encrypted backup from admin Settings, keep the
  last four.
- [ ] Glance at the audit log and the retention dry-run counts before
  ever setting `DATA_RETENTION_DELETE=true`.
