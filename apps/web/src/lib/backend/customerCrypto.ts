import crypto from 'crypto'

/**
 * Field-level encryption for delivered subscription credentials.
 *
 * Firestore encrypts data at rest, but anyone who can read a client
 * document (loose rules, a leaked export, a compromised team login)
 * would otherwise see subscription passwords in plain text. Credentials
 * are therefore encrypted with AES-256-GCM before they are stored. The
 * key lives only in the server environment, never in Firestore or git.
 *
 * Generate a key (run locally, paste the output into Vercel only):
 *   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
 * Set it as CUSTOMER_DATA_ENCRYPTION_KEY (32 bytes, base64 or hex).
 * Losing this key means stored credentials cannot be decrypted, so keep
 * a copy in a password manager. See DATA.md.
 *
 * Ciphertext format: pkenc:v1:<iv>:<authTag>:<ciphertext> (base64url).
 * The version prefix lets a future key/format rotation migrate cleanly.
 */

export class CustomerDataConfigError extends Error {}
export class CustomerDataDecryptError extends Error {}

const PREFIX = 'pkenc:v1:'
const AAD = Buffer.from('primekeys:customer-credentials:v1', 'utf8')

export function parseEncryptionKey(raw: string | undefined | null): Buffer | null {
  if (!raw) return null
  const value = raw.trim()
  if (!value) return null
  // Hex: exactly 64 hex characters.
  if (/^[0-9a-fA-F]{64}$/.test(value)) return Buffer.from(value, 'hex')
  // Base64 / base64url: must decode to exactly 32 bytes.
  try {
    const buf = Buffer.from(value, 'base64')
    if (buf.length === 32) return buf
  } catch {
    return null
  }
  return null
}

function keyFromEnv(envName: string): Buffer {
  const key = parseEncryptionKey(process.env[envName])
  if (!key) {
    throw new CustomerDataConfigError(
      `${envName} is missing or is not a 32-byte base64/hex key. ` +
      'Refusing to store or read customer credentials without encryption. See DATA.md.',
    )
  }
  return key
}

export function customerDataKey(): Buffer {
  return keyFromEnv('CUSTOMER_DATA_ENCRYPTION_KEY')
}

export function hasCustomerDataKey(): boolean {
  return parseEncryptionKey(process.env.CUSTOMER_DATA_ENCRYPTION_KEY) !== null
}

/** Backup payloads may use their own key, falling back to the customer key. */
export function backupKey(): Buffer {
  if (process.env.BACKUP_ENCRYPTION_KEY) return keyFromEnv('BACKUP_ENCRYPTION_KEY')
  return customerDataKey()
}

export function encryptWithKey(plaintext: string, key: Buffer): string {
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)
  cipher.setAAD(AAD)
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return PREFIX + [iv, tag, ciphertext].map(b => b.toString('base64url')).join(':')
}

export function decryptWithKey(payload: string, key: Buffer): string {
  if (!isEncryptedString(payload)) {
    throw new CustomerDataDecryptError('Value is not in pkenc:v1 format')
  }
  const [ivB64, tagB64, dataB64] = payload.slice(PREFIX.length).split(':')
  try {
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivB64, 'base64url'))
    decipher.setAAD(AAD)
    decipher.setAuthTag(Buffer.from(tagB64, 'base64url'))
    return Buffer.concat([
      decipher.update(Buffer.from(dataB64, 'base64url')),
      decipher.final(),
    ]).toString('utf8')
  } catch {
    // Tampered ciphertext, wrong key, or corrupt data. Never leak which.
    throw new CustomerDataDecryptError('Could not decrypt customer data')
  }
}

export function isEncryptedString(value: unknown): value is string {
  return typeof value === 'string' && value.startsWith(PREFIX) && value.split(':').length === 5
}

export interface StoredCredentials {
  enc: string
  v: 1
  alg: 'AES-256-GCM'
}

export function isStoredCredentials(value: unknown): value is StoredCredentials {
  return !!value && typeof value === 'object'
    && isEncryptedString((value as StoredCredentials).enc)
}

export type PlainCredentials =
  | { email: string; password: string }
  | { text: string }

/**
 * Encrypt a credentials value for storage. Accepts the legacy shapes
 * ({ email, password } object or a free-text string) and returns the
 * stored shape. Already-encrypted values pass through unchanged.
 * Throws CustomerDataConfigError when no key is configured, so new
 * plain-text credentials are never written.
 */
export function encryptCredentialsForStorage(
  value: unknown,
): StoredCredentials | null {
  if (value === null || value === undefined || value === '') return null
  if (isStoredCredentials(value)) return value
  const plain: PlainCredentials = typeof value === 'string'
    ? { text: value }
    : {
        email: String((value as any).email || ''),
        password: String((value as any).password || ''),
      }
  if ('text' in plain ? !plain.text.trim() : !plain.email && !plain.password) return null
  return { enc: encryptWithKey(JSON.stringify(plain), customerDataKey()), v: 1, alg: 'AES-256-GCM' }
}

/**
 * Decrypt stored credentials server-side. Legacy plain-text values are
 * returned as-is (read compatibility) so existing customers keep
 * working until the migration re-encrypts them; callers should check
 * isLegacyPlaintextCredentials and re-encrypt opportunistically.
 */
export function decryptStoredCredentials(value: unknown): PlainCredentials | null {
  if (value === null || value === undefined || value === '') return null
  if (isStoredCredentials(value)) {
    const parsed = JSON.parse(decryptWithKey(value.enc, customerDataKey()))
    return parsed as PlainCredentials
  }
  if (typeof value === 'string') return { text: value }
  if (typeof value === 'object') {
    return {
      email: String((value as any).email || ''),
      password: String((value as any).password || ''),
    }
  }
  return null
}

export function isLegacyPlaintextCredentials(value: unknown): boolean {
  if (value === null || value === undefined || value === '') return false
  return !isStoredCredentials(value)
}
