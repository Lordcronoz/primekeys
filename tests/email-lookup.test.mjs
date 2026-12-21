// Admin email lookup shaping: allowlist only, never credentials.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  hashEmailForAudit,
  isOpenTicket,
  shapeClient,
  shapeOrder,
  sortOrdersRecent,
  toIso,
} from '../apps/web/src/lib/backend/emailLookup.ts'

test('shapeClient drops credentials and other stored fields', () => {
  const shaped = shapeClient('c1', {
    service: 'Netflix',
    plan: '12 Months',
    status: 'active',
    expiryDate: '2027-08-15T00:00:00.000Z',
    email: 'riya@example.com',
    whatsapp: '919876543210',
    credentials: { email: 'shared@example.com', password: 'hunter2' },
    credentialsStored: true,
    notes: 'private note',
  })
  assert.deepEqual(shaped, {
    id: 'c1',
    product: 'Netflix',
    plan: '12 Months',
    status: 'active',
    expiryDate: '2027-08-15T00:00:00.000Z',
  })
  assert.equal(JSON.stringify(shaped).includes('hunter2'), false)
})

test('shapeClient falls back to productId, services and duration', () => {
  assert.equal(shapeClient('c2', { productId: 'spotify', duration: 6 }).product, 'spotify')
  assert.equal(shapeClient('c2', { productId: 'spotify', duration: 6 }).plan, '6 Months')
  assert.equal(shapeClient('c3', { services: ['netflix', 'spotify'] }).product, 'netflix, spotify')
  assert.deepEqual(shapeClient('c4', {}), {
    id: 'c4', product: null, plan: null, status: null, expiryDate: null,
  })
})

test('shapeOrder drops phone, UTR and payment references', () => {
  const shaped = shapeOrder('ord1', {
    product: 'netflix',
    total: 1199,
    currency: 'INR',
    status: 'activated',
    createdAt: { seconds: 1786752000 },
    email: 'riya@example.com',
    phone: '919876543210',
    utrNumber: '123456789012',
    paypalOrderId: 'PAYPAL123',
  })
  assert.equal(shaped.amount, 1199)
  assert.equal(shaped.createdAt, new Date(1786752000 * 1000).toISOString())
  const json = JSON.stringify(shaped)
  for (const secret of ['919876543210', '123456789012', 'PAYPAL123', 'riya@example.com']) {
    assert.equal(json.includes(secret), false, secret)
  }
})

test('toIso handles timestamps, strings and junk', () => {
  assert.equal(toIso('2026-12-21T00:00:00.000Z'), '2026-12-21T00:00:00.000Z')
  assert.equal(toIso({ toDate: () => new Date('2026-01-02T03:04:05Z') }), '2026-01-02T03:04:05.000Z')
  assert.equal(toIso({ seconds: 0 }), '1970-01-01T00:00:00.000Z')
  for (const bad of [null, undefined, '', 'not a date', {}, NaN]) {
    assert.equal(toIso(bad), null, JSON.stringify(bad))
  }
})

test('isOpenTicket counts open and legacy records, not closed ones', () => {
  for (const status of ['open', 'pending', 'in-progress', 'OPEN', undefined]) {
    assert.equal(isOpenTicket({ status }), true, String(status))
  }
  for (const status of ['closed', 'resolved', 'done']) {
    assert.equal(isOpenTicket({ status }), false, status)
  }
})

test('hashEmailForAudit is stable, truncated and not the email', () => {
  const hash = hashEmailForAudit('riya@example.com')
  assert.equal(hash, hashEmailForAudit('riya@example.com'))
  assert.notEqual(hash, hashEmailForAudit('other@example.com'))
  assert.equal(hash.length, 32)
  assert.equal(hash.includes('@'), false)
})

test('sortOrdersRecent puts newest first and undated last', () => {
  const sorted = sortOrdersRecent([
    { id: 'old', createdAt: '2026-01-01T00:00:00.000Z' },
    { id: 'none', createdAt: null },
    { id: 'new', createdAt: '2026-12-01T00:00:00.000Z' },
  ])
  assert.deepEqual(sorted.map(o => o.id), ['new', 'old', 'none'])
})
