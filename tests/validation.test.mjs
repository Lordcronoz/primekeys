// Pure validation helpers: OTP reset email/password checks and the
// post-sign-in redirect guard.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { normalizeEmail, validateNewPassword } from '../apps/web/src/lib/backend/otpValidation.ts'
import { safeNext } from '../apps/web/src/lib/safeNext.ts'

test('normalizeEmail trims, lowercases and rejects junk', () => {
  assert.equal(normalizeEmail('  Aaron@Example.COM '), 'aaron@example.com')
  assert.equal(normalizeEmail('a@b.co'), 'a@b.co')
  for (const bad of ['', 'nope', 'a@b', 'a b@c.com', 'a@@b.com', '@b.com', null, undefined, 42, {}]) {
    assert.equal(normalizeEmail(bad), null, JSON.stringify(bad))
  }
  assert.equal(normalizeEmail(`${'a'.repeat(250)}@b.com`), null, 'over 254 chars')
})

test('validateNewPassword enforces length bounds only', () => {
  assert.equal(validateNewPassword('12345678'), null)
  assert.equal(validateNewPassword('a'.repeat(128)), null)
  assert.match(validateNewPassword('short'), /at least 8/)
  assert.match(validateNewPassword('a'.repeat(129)), /128/)
  assert.match(validateNewPassword(undefined), /enter a new password/)
  assert.match(validateNewPassword(12345678), /enter a new password/)
})

test('safeNext only honours same-site paths', () => {
  assert.equal(safeNext('/portal'), '/portal')
  assert.equal(safeNext('/store/netflix'), '/store/netflix')
  assert.equal(safeNext('/track?orderId=abc'), '/track?orderId=abc')
  for (const bad of [
    null, '', 'https://evil.com', '//evil.com', 'evil.com',
    '/\\evil.com', '/%2f%2fevil.com', '/%5cevil.com', '/%00/portal',
    '/auth', '/auth?next=/portal', '/auth/reset', '/portal\u0000',
  ]) {
    assert.equal(safeNext(bad), '/portal', JSON.stringify(bad))
  }
})
