# Customer data protection

Plain-language map of what PrimeKeys stores, how it is protected, and
the steps only Aaron can do in his own accounts. Written 2026-12-20.
Decision: stay on Firestore for now and lock it down properly. SQL
(Postgres) is not automatically safer; the risks below follow the data
to any database. Migration triggers are at the end.

## What is stored where

All in Google Firestore (project primekeys-ops), which encrypts data
at rest:

| Collection | What it holds | Sensitivity |
|---|---|---|
| clients | Name, email, WhatsApp, service, plan, expiry, charge, notes, delivered subscription credentials (encrypted, see below) | High |
| orders | Name, email, phone, product, amount, payment references (UTR, PayPal id) | High |
| payments | Client name/email, service, amount, method, date | Medium |
| tickets | Name, email, support message | Medium |
| users | Account profile, referral code, preferences | Medium |
| leads | Name, email, phone, service interest | Medium |
| catalogue/config | Product prices, stock, UPI id, WhatsApp number. Read by the storefront browser, so nothing secret may live here | Public |
| passwordResetOtps | Hashed reset codes only, 10 minute expiry | Admin SDK only |
| auditLogs | Who on the team did what to which record id, and when. No customer values | Admin SDK only |

Payment card details are never stored. UPI, PayPal and Wise handle
the money side.

## Credential encryption

Delivered subscription credentials in `clients` are encrypted with
AES-256-GCM before storage (`lib/backend/customerCrypto.ts`). The key
lives only in Vercel as `CUSTOMER_DATA_ENCRYPTION_KEY`. A database
leak or a loose rules mistake now exposes ciphertext, not passwords.

- New writes refuse to store plain-text credentials when the key is
  missing. They fail with a clear error instead.
- The browser never receives credentials from Firestore. The portal
  reveal button calls `/api/credentials/reveal`, which decrypts
  server-side only for the verified account owner or a
  founder/cofounder, and audit logs every reveal.
- Legacy plain-text records still work. They re-encrypt automatically
  when revealed, and the founder migration endpoint (admin Settings,
  "Check credential encryption" then "Encrypt legacy credentials")
  converts the rest in one go. Run the check first; it only counts.

### Key setup and rotation (Aaron)

1. Generate a key on your own computer:
   `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`
2. In Vercel, add `CUSTOMER_DATA_ENCRYPTION_KEY` with that value for
   Production and Preview. Never paste it in chat, git, or Firestore.
3. Save a copy in your password manager. If this key is lost, stored
   credentials and encrypted backups cannot be decrypted. There is
   no recovery path, by design.
4. Redeploy, then run the migration check in admin Settings.
5. Rotation later: add the new key, re-encrypt via a migration run,
   then remove the old key. Ask Muse to do this with you; do not
   just swap the value, or existing ciphertext becomes unreadable.

## Backups

There is no free, no-signup cloud bucket that is safe for customer
data, so backups are a founder download, not an automatic upload.

- Admin Settings, "Download encrypted backup", produces one
  AES-256-GCM encrypted JSON file covering clients, orders, payments,
  tickets, users and leads. Secrets are stripped; credentials stay
  encrypted inside it. `BACKUP_ENCRYPTION_KEY` can be set separately,
  otherwise the customer data key is used.
- Routine: download weekly, store the file somewhere only you
  control (password manager attachment or an encrypted folder), keep
  the last 4, delete older ones. Never commit a backup to git, never
  email it in plain text, never store it in the same Google account
  as Firebase if you can avoid it.
- Restore: founder-only endpoint `/api/admin/data/restore`. Dry run
  first (it validates and counts without writing), then restore with
  explicit confirmation. Restore merges by document id and never
  touches catalogue/config or secrets.
- Limit, honestly: a backup only exists when you download it. If the
  database is wiped the day before your weekly download, that week is
  gone. The routine matters more than the tooling.

## Retention

Defaults in `lib/backend/dataSanitize.ts`, swept weekly by
`/api/cron/data-retention`:

| Data | Keep | Why |
|---|---|---|
| Leads with no order | 180 days | Cold leads stop being useful; less PII to lose |
| Closed tickets | 365 days | Support history for disputes, then gone |
| Expired reset codes | 1 day past expiry | Codes die in 10 minutes anyway |
| Audit logs | 730 days | Two years of accountability |
| Clients, orders, payments | Kept while the business needs them | Renewals, disputes, tax records. Review yearly |

The cron is dry-run by default: it counts and logs, deletes nothing.
Deletion starts only when `DATA_RETENTION_DELETE=true` is set in
Vercel, after the dry-run counts have been reviewed.

## Audit log

Team actions that touch customer data write an append-only entry:
client list views, credential reveals and migration, config changes,
order activation, renewals, backup export/restore, retention runs.
Entries hold actor uid and role, action, record id, and time. No
customer names, emails, values, or secrets. Founders can view the
latest entries in admin Settings. Firestore rules must deny all
client access to `auditLogs` (already in the recommended rules file).

## Secrets hygiene

- WhatsApp is manual: customers message PrimeKeys directly and
  replies are sent by hand, so there is no WhatsApp API provider and
  no API key to set, rotate, or leak (Aaron, 2026-12-21). A legacy
  `waApiKey` field from the old setup may still sit in
  `catalogue/config`, which the storefront reads from the browser,
  so treat that old value as exposed and useless: the config
  endpoint strips it from every response and deletes it from
  Firestore on the next settings save. If message volume ever grows
  enough to automate, use Meta's official WhatsApp Cloud API
  directly rather than a middleman.
- The config API never returns secret-looking fields to any role,
  including founder.
- The storefront catalogue hook strips secret-looking fields before
  they reach UI state, as defence in depth. The real fix is that
  secrets no longer live in that document at all.

## Aaron's console checklist

1. `CUSTOMER_DATA_ENCRYPTION_KEY` was added in Vercel on
   2026-12-21. After PR #3 merges and redeploys, run the credential
   migration check, then encrypt legacy records.
2. Save any setting in admin once after PR #3 merges, so the legacy
   WhatsApp key copy in Firestore deletes itself. No WhatsApp API
   key needs setting or rotating: the flow is manual.
3. Firebase Console, Firestore Rules: compare live rules with the
   recommended `firestore.rules` file, test with a customer and a
   team account, then publish. Clients must be owner-or-team read,
   `passwordResetOtps` and `auditLogs` fully denied to clients.
   Note the known blockers in that file (checkout client writes,
   activate anonymous session) before publishing.
4. Turn on 2FA for Google, GitHub, and Vercel. These three accounts
   are the keys to everything.
5. Done 2026-12-21: `FIREBASE_SERVICE_ACCOUNT` replaced with the
   full service-account JSON and the OTP password reset verified
   working end to end. Reveal, backup, migration, and audit all
   depend on the Admin SDK.
6. Weekly: download the encrypted backup. Monthly: glance at the
   audit log and the retention dry-run counts in Vercel logs.

## When SQL becomes worth it

Migrate orders/payments/clients to Postgres (Supabase or Neon free
tiers) when one of these becomes true: revenue reporting by product
or month is a weekly need, order volume makes Firestore queries
awkward or costly, or a second app needs the same relational data.
Until then, locked doors first: rules, encryption, backups, 2FA.
