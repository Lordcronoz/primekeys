// Repo invariants that have bitten before: preview-domain leaks, em
// dashes in customer email, and guide surfaces drifting apart.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  signInAlertEmail,
  paymentSubmittedEmail,
  renewalReminderEmail,
  passwordResetOtpEmail,
  passwordChangedEmail,
  ticketReceivedEmail,
} from '../apps/web/src/lib/backend/emailTemplates.ts'
import { GUIDES } from '../apps/web/src/lib/guides.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const EM_DASH = '\u2014'

function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return sourceFiles(path)
    return /\.(ts|tsx|css)$/.test(entry.name) ? [path] : []
  })
}

test('no preview domain anywhere in apps/web/src', () => {
  const offenders = sourceFiles(join(root, 'apps/web/src'))
    .filter(path => readFileSync(path, 'utf8').includes('primekeys.vercel.app'))
  assert.deepEqual(offenders, [])
})

test('no em dash in email subjects or rendered templates', () => {
  const rendered = [
    signInAlertEmail({ name: 'Test User', email: 'a@b.com', device: 'Phone', timeIst: '1 Jan 2027, 10:00 am' }),
    paymentSubmittedEmail({ name: 'Test User', product: 'Netflix', orderId: 'order-123' }),
    renewalReminderEmail({ name: 'Test User', service: 'Netflix', expiryDate: '1 Jan 2027', daysLeft: 3 }),
    passwordResetOtpEmail({ name: 'Test User', otp: '123456' }),
    passwordChangedEmail({ name: 'Test User', timeIst: '1 Jan 2027, 10:00 am' }),
    ticketReceivedEmail({ name: 'Test User', ticketId: 'ticket-12345678' }),
  ]
  for (const email of rendered) {
    assert.ok(!email.subject.includes(EM_DASH), `subject: ${email.subject}`)
    assert.ok(!email.html.includes(EM_DASH), `body for subject: ${email.subject}`)
  }
  // Subjects also live in resend.ts, outside the template module.
  for (const file of ['emailTemplates.ts', 'resend.ts']) {
    const source = readFileSync(join(root, 'apps/web/src/lib/backend', file), 'utf8')
    assert.ok(!source.includes(EM_DASH), `${file} contains an em dash`)
  }
})

test('sitemap reads guides from the registry, not a hand-kept list', () => {
  const sitemap = readFileSync(join(root, 'apps/web/src/app/sitemap.ts'), 'utf8')
  assert.match(sitemap, /from '@\/lib\/guides'/)
  assert.match(sitemap, /GUIDES\.map/)
})

test('guide registry is sane: unique slugs, real dates, page exists, no em dash', () => {
  const slugs = GUIDES.map(g => g.slug)
  assert.equal(new Set(slugs).size, slugs.length, 'duplicate guide slug')
  for (const guide of GUIDES) {
    assert.match(guide.published, /^\d{4}-\d{2}-\d{2}$/, guide.slug)
    assert.match(guide.updated, /^\d{4}-\d{2}-\d{2}$/, guide.slug)
    assert.ok(guide.updated >= guide.published, `${guide.slug} updated before published`)
    assert.ok(guide.readMinutes >= 1, guide.slug)
    assert.ok(
      existsSync(join(root, 'apps/web/src/app/guides', guide.slug, 'page.tsx')),
      `${guide.slug} has no page`,
    )
    for (const value of Object.values(guide)) {
      if (typeof value === 'string') assert.ok(!value.includes(EM_DASH), `${guide.slug}: ${value}`)
    }
  }
})
