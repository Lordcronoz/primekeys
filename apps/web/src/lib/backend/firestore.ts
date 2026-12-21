import * as admin from 'firebase-admin'
import { encryptCredentialsForStorage } from './customerCrypto'

let _db: admin.firestore.Firestore | null = null
let _auth: admin.auth.Auth | null = null

function getAdminApp() {
  if (!admin.apps.length) {
    let serviceAccount: object
    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
      serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
    } else {
      throw new Error('Firebase service account not configured')
    }
    admin.initializeApp({ credential: admin.credential.cert(serviceAccount) })
  }
  return admin.apps[0]!
}

export function getDb() {
  if (!_db) _db = getAdminApp().firestore()
  return _db
}

export function getAdminAuth() {
  if (!_auth) _auth = admin.auth(getAdminApp())
  return _auth
}

export const db        = new Proxy({} as admin.firestore.Firestore, { get: (_, p) => Reflect.get(getDb(), p) })
export const adminAuth = new Proxy({} as admin.auth.Auth, { get: (_, p) => Reflect.get(getAdminAuth(), p) })

export interface Order {
  id:            string
  name:          string
  email:         string
  phone:         string
  product:       string
  duration:      number
  total:         number
  currency:      string
  status:        string
  utrNumber?:    string
  paypalOrderId?: string
  paymentMethod?: string
  createdAt?:    any
  updatedAt?:    any
  activatedAt?:  string
  utrSubmittedAt?: any
  notifiedAt?:     any
  cartNotifiedAt?: any
  upiAttempts?:    number
}

export async function createOrder(data: Record<string, any>) {
  const ref = await db.collection('orders').add({
    ...data,
    status:    data.status || 'pending',
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  })
  return ref.id
}

export async function getOrderByPaypalId(paypalOrderId: string) {
  const snap = await db.collection('orders').where('paypalOrderId', '==', paypalOrderId).limit(1).get()
  if (snap.empty) return null
  return { id: snap.docs[0].id, ...snap.docs[0].data() }
}

export async function getOrder(orderId: string): Promise<Order | null> {
  const doc = await db.collection('orders').doc(orderId).get()
  if (!doc.exists) return null
  return { id: doc.id, ...doc.data() } as Order
}

/**
 * Atomically claim a one-time notification stamp on an order. Returns
 * true only for the caller that set it, so parallel or repeated calls
 * cannot send the same email twice. Field is 'notifiedAt' for the
 * single-order confirmation and 'cartNotifiedAt' for the combined cart
 * email, which are separate sends in the checkout flow.
 */
export async function claimOrderNotification(
  orderId: string,
  field: 'notifiedAt' | 'cartNotifiedAt',
): Promise<boolean> {
  const ref = db.collection('orders').doc(orderId)
  return db.runTransaction(async tx => {
    const snap = await tx.get(ref)
    if (!snap.exists || snap.data()?.[field]) return false
    tx.update(ref, { [field]: admin.firestore.FieldValue.serverTimestamp() })
    return true
  })
}

export async function updateOrder(orderId: string, data: Record<string, any>) {
  await db.collection('orders').doc(orderId).update({
    ...data,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  })
}


/**
 * Encrypt delivered subscription credentials before any client write.
 * Throws when CUSTOMER_DATA_ENCRYPTION_KEY is missing, so a new client
 * record can never silently store a plain-text password. The
 * credentialsStored flag lets the portal show a reveal button without
 * the browser ever receiving the credential value itself.
 */
export function protectClientData(data: Record<string, any>): Record<string, any> {
  if (!('credentials' in data)) return data
  const stored = encryptCredentialsForStorage(data.credentials)
  return { ...data, credentials: stored, credentialsStored: !!stored }
}

export async function createClient(data: Record<string, any>) {
  const ref = await db.collection('clients').add({
    ...protectClientData(data),
    status:    'active',
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  })
  return ref.id
}

export async function getClients() {
  const snap = await db.collection('clients').orderBy('createdAt', 'desc').get()
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function getClient(clientId: string) {
  const doc = await db.collection('clients').doc(clientId).get()
  if (!doc.exists) return null
  return { id: doc.id, ...doc.data() }
}

export async function updateClient(clientId: string, data: Record<string, any>) {
  await db.collection('clients').doc(clientId).update({
    ...protectClientData(data),
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  })
}

export async function createTicket(data: Record<string, any>) {
  const ref = await db.collection('tickets').add({
    ...data,
    status:    'open',
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  })
  return ref.id
}

export async function createLead(data: Record<string, any>) {
  const ref = await db.collection('leads').add({
    ...data,
    status:    'cold',
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  })
  return ref.id
}

export async function utrExists(utrNumber: string) {
  const snap = await db.collection('orders').where('utrNumber', '==', utrNumber).limit(1).get()
  return !snap.empty
}

export async function logPayment(data: {
  orderId: string
  clientName: string
  clientEmail: string
  service: string
  amount: number
  currency: string
  utr?: string
  paypalOrderId?: string
  paymentMethod: 'upi' | 'paypal' | 'wise'
  date: string
}) {
  const ref = await db.collection('payments').add({ ...data, createdAt: admin.firestore.FieldValue.serverTimestamp() })
  return ref.id
}

export async function createClientFromOrder(orderData: {
  name: string
  email: string
  phone: string
  product: string
  duration: number
  total: number
  currency: string
  orderId: string
  credentials?: { email: string; password: string }
}) {
  const productMap: Record<string, string> = {
    netflix: 'Netflix', spotify: 'Spotify', chatgpt: 'ChatGPT Plus',
    youtube: 'YouTube Premium', disney: 'Disney+', canva: 'Canva Pro',
    amazon: 'Amazon Prime', linkedin: 'LinkedIn Premium', appletv: 'Apple TV+',
  }
  const expiryDate = new Date()
  expiryDate.setMonth(expiryDate.getMonth() + orderData.duration)
  const ref = await db.collection('clients').add({
    name:         orderData.name,
    email:        orderData.email,
    whatsapp:     orderData.phone,
    service:      productMap[orderData.product] || orderData.product,
    productId:    orderData.product,
    plan:         `${orderData.duration} Months`,
    charge:       orderData.total,
    cost:         0,
    source:       'Website',
    referralCode: '',
    credentials:  encryptCredentialsForStorage(orderData.credentials),
    credentialsStored: !!orderData.credentials,
    expiryDate:   expiryDate.toISOString(),
    status:       'active',
    services:     [orderData.product],
    refCount:     0,
    tier:         'bronze',
    notes:        '',
    createdAt:    admin.firestore.FieldValue.serverTimestamp(),
  })
  return ref.id
}

export async function getProductCount(): Promise<number> {
  const snap = await db.collection('catalogue').doc('config').get()
  if (!snap.exists) return 9
  const data = snap.data()
  if (!data) return 9
  const count = Object.keys(data).filter(k => !k.startsWith('_')).length
  return Math.max(count, 9)
}

export async function validateReferralCode(code: string): Promise<{ valid: boolean; discount: number; referrerEmail?: string }> {
  const normalized = code.trim().toUpperCase()
  if (!normalized) return { valid: false, discount: 0 }
  // Codes live on the client record (referralCode) or the user profile
  // (refCode, what the portal shows). Accept either so a code the
  // portal displays always works at checkout. The discount is 10% off
  // the referred order; there is no automatic referrer reward.
  const byClient = await db.collection('clients').where('referralCode', '==', normalized).limit(1).get()
  if (!byClient.empty) {
    return { valid: true, discount: 10, referrerEmail: byClient.docs[0].data().email }
  }
  const byUser = await db.collection('users').where('refCode', '==', normalized).limit(1).get()
  if (!byUser.empty) {
    return { valid: true, discount: 10, referrerEmail: byUser.docs[0].data().email }
  }
  return { valid: false, discount: 0 }
}

export async function applyReferralReward(clientId: string) {
  await db.collection('clients').doc(clientId).update({ refCount: admin.firestore.FieldValue.increment(1) })
}

export async function getConfig(): Promise<Record<string, any>> {
  const snap = await db.collection('catalogue').doc('config').get()
  if (!snap.exists) return {}
  return snap.data() || {}
}

export async function updateConfig(data: Record<string, any>): Promise<void> {
  await db.collection('catalogue').doc('config').set(
    { ...data, _updatedAt: admin.firestore.FieldValue.serverTimestamp() },
    { merge: true }
  )
}

export async function getTemplates(): Promise<Record<string, any>> {
  const snap = await db.collection('catalogue').doc('templates').get()
  if (!snap.exists) return {}
  return snap.data() || {}
}

export async function updateTemplates(data: Record<string, any>): Promise<void> {
  await db.collection('catalogue').doc('templates').set(
    { ...data, _updatedAt: admin.firestore.FieldValue.serverTimestamp() },
    { merge: true }
  )
}
