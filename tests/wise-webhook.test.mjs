// Wise webhook signature verification: embedded production public
// key as default, env override only, fail closed on bad signatures.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import {
  WISE_PRODUCTION_PUBLIC_KEY,
  resolveWisePublicKey,
  verifyWiseSignature,
} from '../apps/web/src/lib/backend/wiseWebhook.ts'

test('embedded default is Wise published production key and parses', () => {
  // Exact key from docs.wise.com/guides/developer/webhooks/event-handling
  // (verified 2026-12-21). Guards against accidental edits.
  assert.match(WISE_PRODUCTION_PUBLIC_KEY, /^-----BEGIN PUBLIC KEY-----\nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAvO8vXV\+JksBzZAY6GhSO\n/)
  assert.match(WISE_PRODUCTION_PUBLIC_KEY, /HwIDAQAB\n-----END PUBLIC KEY-----$/)
  const key = crypto.createPublicKey(WISE_PRODUCTION_PUBLIC_KEY)
  assert.equal(key.asymmetricKeyType, 'rsa')
  assert.equal(key.asymmetricKeyDetails.modulusLength, 2048)
})

test('resolveWisePublicKey defaults to embedded key, override wins', () => {
  assert.equal(resolveWisePublicKey(undefined), WISE_PRODUCTION_PUBLIC_KEY)
  assert.equal(resolveWisePublicKey(''), WISE_PRODUCTION_PUBLIC_KEY)
  assert.equal(resolveWisePublicKey('   '), WISE_PRODUCTION_PUBLIC_KEY)
  const override = '-----BEGIN PUBLIC KEY-----\\nABC\\n-----END PUBLIC KEY-----'
  assert.equal(
    resolveWisePublicKey(override),
    '-----BEGIN PUBLIC KEY-----\nABC\n-----END PUBLIC KEY-----',
    'literal \\n escapes normalised for one-line Vercel values',
  )
})

test('verifyWiseSignature accepts a genuine RSA-SHA256 signature', () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 })
  const pem = publicKey.export({ type: 'spki', format: 'pem' })
  const body = JSON.stringify({ data: { resource: { id: 123 } }, event_type: 'transfers#state-change' })
  const signature = crypto.createSign('RSA-SHA256').update(body).sign(privateKey, 'base64')
  assert.equal(verifyWiseSignature(body, signature, pem), true)
})

test('verifyWiseSignature fails closed on tampering and junk', () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 })
  const pem = publicKey.export({ type: 'spki', format: 'pem' })
  const body = JSON.stringify({ data: { resource: { id: 123 } } })
  const signature = crypto.createSign('RSA-SHA256').update(body).sign(privateKey, 'base64')
  assert.equal(verifyWiseSignature(body.replace('123', '999'), signature, pem), false, 'tampered body')
  assert.equal(verifyWiseSignature(body, null, pem), false, 'missing signature')
  assert.equal(verifyWiseSignature(body, '', pem), false, 'empty signature')
  assert.equal(verifyWiseSignature(body, 'not-base64!!', pem), false, 'malformed signature')
  assert.equal(verifyWiseSignature(body, signature, 'not a key'), false, 'unusable key')
  // A signature made by any other key must not verify against the
  // embedded Wise production key (the no-env-var default path).
  assert.equal(verifyWiseSignature(body, signature), false, 'foreign signature vs Wise key')
})
