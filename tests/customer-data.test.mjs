// Customer data protection: credential encryption, backup sanitizing,
// and retention defaults. Uses a throwaway test key only.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'

process.env.CUSTOMER_DATA_ENCRYPTION_KEY = crypto.randomBytes(32).toString('base64')

const {
  parseEncryptionKey,
  encryptWithKey,
  decryptWithKey,
  encryptCredentialsForStorage,
  decryptStoredCredentials,
  isLegacyPlaintextCredentials,
  isStoredCredentials,
  CustomerDataDecryptError,
} = await import('../apps/web/src/lib/backend/customerCrypto.ts')

test('parseEncryptionKey accepts 32-byte base64 and hex only', () => {
  const raw = crypto.randomBytes(32)
  assert.deepEqual(parseEncryptionKey(raw.toString('base64')), raw)
  assert.deepEqual(parseEncryptionKey(raw.toString('hex')), raw)
  assert.equal(parseEncryptionKey('short'), null)
  assert.equal(parseEncryptionKey(crypto.randomBytes(16).toString('base64')), null)
  assert.equal(parseEncryptionKey(''), null)
  assert.equal(parseEncryptionKey(undefined), null)
})

test('encrypt/decrypt round trip with versioned format', () => {
  const key = crypto.randomBytes(32)
  const payload = encryptWithKey('hello customer', key)
  assert.match(payload, /^pkenc:v1:/)
  assert.equal(decryptWithKey(payload, key), 'hello customer')
  // Random IV: same plaintext encrypts differently each time.
  assert.notEqual(encryptWithKey('hello customer', key), payload)
})

test('tampered ciphertext and wrong key are rejected', () => {
  const key = crypto.randomBytes(32)
  const payload = encryptWithKey('secret', key)
  const parts = payload.split(':')
  parts[4] = Buffer.from('tampered-data').toString('base64url')
  assert.throws(() => decryptWithKey(parts.join(':'), key), CustomerDataDecryptError)
  assert.throws(() => decryptWithKey(payload, crypto.randomBytes(32)), CustomerDataDecryptError)
  assert.throws(() => decryptWithKey('not-encrypted', key), CustomerDataDecryptError)
})

test('credentials encrypt on storage and decrypt server-side', () => {
  const stored = encryptCredentialsForStorage({ email: 'a@b.com', password: 'pw123456' })
  assert.equal(isStoredCredentials(stored), true)
  assert.equal(JSON.stringify(stored).includes('pw123456'), false)
  assert.deepEqual(decryptStoredCredentials(stored), { email: 'a@b.com', password: 'pw123456' })
  const textStored = encryptCredentialsForStorage('login: x / pass: y')
  assert.deepEqual(decryptStoredCredentials(textStored), { text: 'login: x / pass: y' })
  assert.equal(encryptCredentialsForStorage(null), null)
  assert.equal(encryptCredentialsForStorage(''), null)
  // Already encrypted passes through unchanged.
  assert.equal(encryptCredentialsForStorage(stored), stored)
})

test('legacy plaintext is readable and detectable for migration', () => {
  const legacy = { email: 'old@b.com', password: 'oldpass' }
  assert.equal(isLegacyPlaintextCredentials(legacy), true)
  assert.deepEqual(decryptStoredCredentials(legacy), legacy)
  assert.equal(isLegacyPlaintextCredentials('plain text creds'), true)
  assert.equal(isLegacyPlaintextCredentials(null), false)
  const migrated = encryptCredentialsForStorage(legacy)
  assert.equal(isLegacyPlaintextCredentials(migrated), false)
})

test('missing key fails safe instead of storing plaintext', async () => {
  const saved = process.env.CUSTOMER_DATA_ENCRYPTION_KEY
  delete process.env.CUSTOMER_DATA_ENCRYPTION_KEY
  try {
    assert.throws(
      () => encryptCredentialsForStorage({ email: 'a@b.com', password: 'pw' }),
      /CUSTOMER_DATA_ENCRYPTION_KEY/,
    )
  } finally {
    process.env.CUSTOMER_DATA_ENCRYPTION_KEY = saved
  }
})

test('backup sanitizer strips secrets and encrypts legacy credentials', async () => {
  const { sanitizeForExport, RETENTION_DAYS } = await import(
    '../apps/web/src/lib/backend/dataSanitize.ts'
  )
  const encryptor = {
    encrypt: encryptCredentialsForStorage,
    hasKey: () => true,
    isLegacy: isLegacyPlaintextCredentials,
  }
  const { doc, droppedCredentials } = sanitizeForExport('clients', {
    name: 'Test',
    waApiKey: 'should-not-export',
    apiToken: 'nope',
    credentials: { email: 'a@b.com', password: 'plainpw' },
  }, encryptor)
  assert.equal('waApiKey' in doc, false)
  assert.equal('apiToken' in doc, false)
  assert.equal(droppedCredentials, false)
  assert.equal(isStoredCredentials(doc.credentials), true)
  assert.equal(JSON.stringify(doc).includes('plainpw'), false)

  const configDoc = sanitizeForExport('orders', { total: 100, secret: 'x' }).doc
  assert.deepEqual(configDoc, { total: 100 })

  assert.ok(RETENTION_DAYS.leads >= 90)
  assert.ok(RETENTION_DAYS.closedTickets >= 180)
  assert.ok(RETENTION_DAYS.auditLogs >= 365)
})
