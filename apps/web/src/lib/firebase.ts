import { initializeApp, getApps } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

// Web config values are not secrets. Env vars (see apps/web/.env.example)
// win when set, so a preview can point at another Firebase project; the
// current production values are the fallback so sign-in keeps working
// even if the env vars were never added in Vercel.
const firebaseConfig = {
  apiKey:            process.env.NEXT_PUBLIC_FIREBASE_API_KEY || 'AIzaSyCHWc7r9W6GjGcNKYhQPxPqCETnUkEcCSM',
  authDomain:        process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || 'primekeys-ops.firebaseapp.com',
  projectId:         process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'primekeys-ops',
  storageBucket:     process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || 'primekeys-ops.firebasestorage.app',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '378777855555',
  appId:             process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '1:378777855555:web:3b97e7a9dd5c5590c0d6f6',
  measurementId:     'G-7XHPKNPC5G',
}

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0]

// App Check, browser only (document does not exist during SSR).
// Only initialise with a real reCAPTCHA site key. The old code fell back
// to a placeholder key, which made reCAPTCHA fail on every page load and,
// if App Check enforcement is on in the Firebase console, can get Auth
// and Firestore requests rejected. No key means no App Check, and
// sign-in works normally.
// Note: with a real key set, the CSP in next.config.ts must also allow
// https://www.google.com and https://www.gstatic.com (script, frame and
// connect), or reCAPTCHA is blocked and App Check tokens never arrive.
const recaptchaSiteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY
const hasRealRecaptchaKey =
  !!recaptchaSiteKey &&
  !/placeholder|replace|your_/i.test(recaptchaSiteKey)

if (typeof window !== 'undefined' && hasRealRecaptchaKey) {
  import('@firebase/app-check').then(({ initializeAppCheck, ReCaptchaEnterpriseProvider }) => {
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(recaptchaSiteKey),
      isTokenAutoRefreshEnabled: true,
    })
  }).catch(() => {})
}

export const auth = getAuth(app)
export const db   = getFirestore(app)

export default app
