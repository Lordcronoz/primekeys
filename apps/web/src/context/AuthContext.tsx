'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { onAuthStateChanged, User, signOut as firebaseSignOut } from 'firebase/auth'
import { auth, db } from '@/lib/firebase'
import { doc, runTransaction } from 'firebase/firestore'
import { TEAM_ROLES } from '@primekeys/shared'

// --- Dev bypass ---
const DEV_BYPASS = process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_DEV_BYPASS === 'true'

const MOCK_USER = {
  uid: 'dev-user-000',
  email: 'aaronjthomas.cj@gmail.com',
  displayName: 'Aaron Joy Thomas',
  emailVerified: true,
} as unknown as User

const MOCK_USER_DATA = {
  name: 'Aaron Joy Thomas',
  email: 'aaronjthomas.cj@gmail.com',
  role: 'Founder & CEO',
  refCode: 'PRIMEAARON',
  refCount: 3,
  refReward: 30,
  createdAt: '2025-01-15T00:00:00.000Z',
}


// --- Types ---
interface AuthContextType {
  user: User | null
  userData: any | null
  role: string | null
  loading: boolean
  isTeam: boolean
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [userData, setUserData] = useState<any | null>(null)
  const [role, setRole] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // DEV BYPASS: skip Firebase entirely
    if (DEV_BYPASS) {
      setUser(MOCK_USER)
      setUserData(MOCK_USER_DATA)
      setRole(TEAM_ROLES[MOCK_USER.email as keyof typeof TEAM_ROLES]?.role ?? 'Founder & CEO')
      setLoading(false)
      return
    }

    // REAL Firebase auth
    // Sequence guard: a slow Firestore read for an earlier auth state
    // must not overwrite a newer sign-in or sign-out.
    let seq = 0
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      const mySeq = ++seq
      if (!firebaseUser) {
        setUser(null)
        setUserData(null)
        setRole(null)
        setLoading(false)
        return
      }

      // The session is known as soon as Firebase reports it. Do not keep
      // the whole app in a loading state while Firestore is fetched, or
      // a slow or blocked Firestore read looks like broken sign-in.
      setUser(firebaseUser)
      setLoading(false)

      const email = firebaseUser.email || ''
      const teamRole = firebaseUser.emailVerified ? TEAM_ROLES[email as keyof typeof TEAM_ROLES] : undefined
      const fallbackUserData = {
        name: firebaseUser.displayName || 'User',
        email: firebaseUser.email,
        role: teamRole ? teamRole.role : 'client',
        refCode: '',
        refCount: 0,
        refReward: 0,
        createdAt: new Date().toISOString(),
      }

      try {
        const userRef = doc(db, 'users', firebaseUser.uid)
        // Transaction so first sign-in creates the profile exactly once
        // and never overwrites a name the sign-up form just saved. It
        // also repairs profiles created before updateProfile finished,
        // which were stuck with the placeholder name "User".
        const finalUserData = await runTransaction(db, async (tx) => {
          const snap = await tx.get(userRef)
          if (!snap.exists()) {
            tx.set(userRef, fallbackUserData)
            return fallbackUserData
          }
          const data = snap.data()
          if ((!data.name || data.name === 'User') && firebaseUser.displayName) {
            tx.update(userRef, { name: firebaseUser.displayName })
            return { ...data, name: firebaseUser.displayName }
          }
          return data
        })
        if (mySeq !== seq) return
        setUserData(finalUserData)
        setRole(teamRole ? teamRole.role : (finalUserData.role ?? null))
      } catch (error) {
        // Signed in but profile unreadable (offline, rules, App Check).
        // Keep the session usable with fallback data instead of leaving
        // userData null, which broke portal rendering.
        console.error('Auth profile load failed:', error)
        if (mySeq !== seq) return
        setUserData(fallbackUserData)
        setRole(fallbackUserData.role)
      }
    })

    return () => unsubscribe()
  }, [])

  const signOut = async () => {
    try {
      if (!DEV_BYPASS) await firebaseSignOut(auth)
    } catch (error) {
      console.error('Sign out failed:', error)
    } finally {
      // Clear local state even in dev bypass (previously a no-op, so the
      // mock user could never sign out) and even if Firebase errors, so
      // the UI never shows a signed-in user who asked to sign out. The
      // auth listener will also fire and confirm this.
      setUser(null)
      setUserData(null)
      setRole(null)
      setLoading(false)
    }
  }

  // Team status comes from the email allowlist only, never from a
  // client-writable Firestore role field, and only with a verified
  // email so a pre-registered team address cannot inherit access.
  const isTeam = !!user?.email && user.emailVerified && user.email in TEAM_ROLES

  return (
    <AuthContext.Provider value={{ user, userData, role, loading, isTeam, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)

