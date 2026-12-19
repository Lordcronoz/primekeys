'use client'

import { useState } from 'react'
import { Eye, EyeOff, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  OAuthProvider,
  signInWithPopup,
  sendPasswordResetEmail,
  updateProfile,
} from 'firebase/auth'
import { auth } from '@/lib/firebase'
import { notifySignIn } from '@/lib/signInAlert'

export default function AuthPage() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [socialLoading, setSocialLoading] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [resetSent, setResetSent] = useState(false)
  const router = useRouter()

  const friendlyError = (code: string) => {
    const map: Record<string, string> = {
      'auth/user-not-found':        'No account found with this email.',
      'auth/wrong-password':        'Incorrect password.',
      'auth/invalid-credential':    'Invalid email or password.',
      'auth/email-already-in-use':  'An account with this email already exists.',
      'auth/weak-password':         'Password must be at least 6 characters.',
      'auth/invalid-email':         'Please enter a valid email address.',
      'auth/too-many-requests':     'Too many attempts. Please try again later.',
      'auth/popup-closed-by-user':  'Sign-in was cancelled.',
      'auth/popup-blocked':         'Popup was blocked. Please allow popups for this site.',
    }
    return map[code] || 'Something went wrong. Please try again.'
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      if (mode === 'signin') {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password)
        notifySignIn(cred.user)
      } else {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password)
        if (name.trim()) await updateProfile(cred.user, { displayName: name.trim() })
      }
      router.push('/portal')
    } catch (err: any) {
      setError(friendlyError(err.code))
    } finally {
      setLoading(false)
    }
  }

  const handleSocial = async (provider: 'google' | 'microsoft') => {
    setError(null)
    setSocialLoading(provider)
    try {
      if (provider === 'google') {
        const cred = await signInWithPopup(auth, new GoogleAuthProvider())
        notifySignIn(cred.user)
      } else {
        const msProvider = new OAuthProvider('microsoft.com')
        msProvider.setCustomParameters({ prompt: 'select_account' })
        const cred = await signInWithPopup(auth, msProvider)
        notifySignIn(cred.user)
      }
      router.push('/portal')
    } catch (err: any) {
      setError(friendlyError(err.code))
    } finally {
      setSocialLoading(null)
    }
  }

  const handleForgotPassword = async () => {
    if (!email.trim()) { setError('Enter your email above first.'); return }
    setLoading(true)
    setError(null)
    try {
      await sendPasswordResetEmail(auth, email.trim())
      setResetSent(true)
    } catch (err: any) {
      setError(friendlyError(err.code))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="pk-auth" style={{
      minHeight: '100vh',
      display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
      background: '#fbfaf7', color: '#171512',
      padding: '120px 24px 72px',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    }}>
      <style>{`
        .pk-auth :focus-visible { outline: 3px solid #1a73e8; outline-offset: 2px; }
        .pk-auth input::placeholder { color: #6f6a61; opacity: 1; }
        @keyframes spin { from { transform: rotate(0); } to { transform: rotate(360deg); } }
      `}</style>

      <div style={{ width: '100%', maxWidth: 420 }}>
        <Link href="/" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', minHeight: 44, marginBottom: 32 }}>
          <span style={{ fontSize: 17, fontWeight: 800, letterSpacing: '-0.02em' }}>
            <span style={{ color: '#8a6d14' }}>PRIME</span>
            <span style={{ color: '#171512' }}>KEYS</span>
          </span>
        </Link>

        <h1 style={{ fontSize: 32, fontWeight: 700, color: '#171512', letterSpacing: '-0.03em', margin: '0 0 8px' }}>
          {mode === 'signin' ? 'Welcome back' : 'Create account'}
        </h1>
        <p style={{ fontSize: 15, lineHeight: 1.6, color: '#4c4740', margin: '0 0 32px' }}>
          {mode === 'signin' ? 'Sign in to manage your subscriptions.' : 'Create an account to manage your subscriptions.'}
        </p>

        {/* Mode tabs */}
        <div style={{ display: 'flex', gap: 28, borderBottom: '1px solid #e7e1d3', marginBottom: 28 }}>
          {(['signin', 'signup'] as const).map(m => (
            <button key={m} onClick={() => { setMode(m); setError(null); setResetSent(false) }} aria-pressed={mode === m} style={{
              minHeight: 44, padding: '0 2px', border: 'none', background: 'transparent',
              borderBottom: mode === m ? '2px solid #8a6d14' : '2px solid transparent',
              marginBottom: -1,
              fontSize: 15, fontWeight: mode === m ? 700 : 500, cursor: 'pointer', fontFamily: 'inherit',
              color: mode === m ? '#171512' : '#4c4740',
            }}>
              {m === 'signin' ? 'Sign in' : 'Sign up'}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {resetSent && (
            <div role="status" style={{ padding: '12px 16px', background: '#e6f4ea', border: '1px solid #b7dfc2', borderRadius: 12, fontSize: 14, lineHeight: 1.5, color: '#137333' }}>
              Password reset email sent. Check your inbox.
            </div>
          )}
          {error && (
            <div role="alert" style={{ padding: '12px 16px', background: '#fdf3f2', border: '1px solid #f3c6c2', borderRadius: 12, fontSize: 14, lineHeight: 1.5, color: '#b3261e' }}>
              {error}
            </div>
          )}

          {/* Social buttons */}
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={() => handleSocial('google')} disabled={!!socialLoading || loading} title="Continue with Google"
              style={{ flex: 1, minHeight: 48, background: '#ffffff', border: '1px solid #e7e1d3', borderRadius: 980, cursor: socialLoading || loading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, color: '#171512', fontSize: 14, fontWeight: 600, fontFamily: 'inherit', transition: 'border-color 0.15s' }}
              onMouseEnter={e => { if (!socialLoading) (e.currentTarget as HTMLButtonElement).style.borderColor = '#c9c0ab' }}
              onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.borderColor = '#e7e1d3'}
            >
              {socialLoading === 'google' ? <div style={spinnerStyle} /> : (
                <><svg width="16" height="16" viewBox="0 0 18 18"><path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.716v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"/><path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.185l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18z"/><path fill="#FBBC05" d="M3.964 10.706c-.18-.54-.282-1.117-.282-1.706s.102-1.166.282-1.706V4.962H.957C.347 6.175 0 7.55 0 9s.348 2.825.957 4.038l3.007-2.332z"/><path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.962L3.964 6.294C4.672 4.167 6.656 3.58 9 3.58z"/></svg>Google</>
              )}
            </button>

            <button onClick={() => handleSocial('microsoft')} disabled={!!socialLoading || loading} title="Continue with Microsoft"
              style={{ flex: 1, minHeight: 48, background: '#ffffff', border: '1px solid #e7e1d3', borderRadius: 980, cursor: socialLoading || loading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, color: '#171512', fontSize: 14, fontWeight: 600, fontFamily: 'inherit', transition: 'border-color 0.15s' }}
              onMouseEnter={e => { if (!socialLoading) (e.currentTarget as HTMLButtonElement).style.borderColor = '#c9c0ab' }}
              onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.borderColor = '#e7e1d3'}
            >
              {socialLoading === 'microsoft' ? <div style={spinnerStyle} /> : (
                <><svg width="16" height="16" viewBox="0 0 21 21"><rect x="1" y="1" width="9" height="9" fill="#f25022"/><rect x="11" y="1" width="9" height="9" fill="#7fba00"/><rect x="1" y="11" width="9" height="9" fill="#00a4ef"/><rect x="11" y="11" width="9" height="9" fill="#ffb900"/></svg>Microsoft</>
              )}
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }} aria-hidden="true">
            <div style={{ flex: 1, height: 1, background: '#e7e1d3' }} />
            <span style={{ fontSize: 13, color: '#6f6a61' }}>or</span>
            <div style={{ flex: 1, height: 1, background: '#e7e1d3' }} />
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-name" style={labelStyle}>Full name</label>
                <input id="auth-name" type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Your full name" autoComplete="name"
                  style={inputStyle}
                  onFocus={e => (e.currentTarget.style.borderColor = '#8a6d14')}
                  onBlur={e => (e.currentTarget.style.borderColor = '#e7e1d3')}
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" style={labelStyle}>Email</label>
              <input id="auth-email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required autoComplete="email"
                style={inputStyle}
                onFocus={e => (e.currentTarget.style.borderColor = '#8a6d14')}
                onBlur={e => (e.currentTarget.style.borderColor = '#e7e1d3')}
              />
            </div>

            <div>
              <label htmlFor="auth-password" style={labelStyle}>Password</label>
              <div style={{ position: 'relative' }}>
                <input id="auth-password" type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  style={{ ...inputStyle, paddingRight: 52 }}
                  onFocus={e => (e.currentTarget.style.borderColor = '#8a6d14')}
                  onBlur={e => (e.currentTarget.style.borderColor = '#e7e1d3')}
                />
                <button type="button" onClick={() => setShowPw(!showPw)} aria-label={showPw ? 'Hide password' : 'Show password'} style={{ position: 'absolute', right: 4, top: '50%', transform: 'translateY(-50%)', width: 44, height: 44, background: 'none', border: 'none', cursor: 'pointer', color: '#4c4740', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, fontFamily: 'inherit' }}>
                  {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {mode === 'signin' && (
              <div style={{ textAlign: 'right', marginTop: -6 }}>
                <button type="button" onClick={handleForgotPassword} disabled={loading} style={{ fontSize: 14, fontWeight: 600, color: '#8a6d14', background: 'none', border: 'none', cursor: 'pointer', padding: '0 2px', minHeight: 44, fontFamily: 'inherit' }}>
                  Forgot password?
                </button>
              </div>
            )}

            <button type="submit" disabled={loading} style={{
              minHeight: 52, width: '100%', marginTop: 4,
              background: loading ? '#6f6a61' : '#171512',
              color: '#ffffff', border: '1px solid #171512', borderRadius: 980,
              fontSize: 16, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              transition: 'background 0.15s',
            }}
            onMouseEnter={e => { if (!loading) (e.currentTarget as HTMLButtonElement).style.background = '#2c2822' }}
            onMouseLeave={e => { if (!loading) (e.currentTarget as HTMLButtonElement).style.background = '#171512' }}
            >
              {loading ? <div style={spinnerStyle} /> : <>{mode === 'signin' ? 'Sign in' : 'Create account'}<ArrowRight size={16} /></>}
            </button>
          </form>

          <p style={{ textAlign: 'center', fontSize: 14, color: '#4c4740', margin: '8px 0 0' }}>
            Questions?{' '}
            <a href="https://wa.me/918111956481" target="_blank" rel="noreferrer" style={{ color: '#8a6d14', textDecoration: 'none', fontWeight: 600, display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>
              WhatsApp us
            </a>
          </p>
        </div>
      </div>
    </div>
  )
}

const labelStyle: React.CSSProperties = { fontSize: 13, fontWeight: 600, color: '#171512', display: 'block', marginBottom: 8 }
const inputStyle: React.CSSProperties = { width: '100%', height: 48, padding: '0 16px', background: '#ffffff', border: '1px solid #e7e1d3', borderRadius: 12, color: '#171512', fontSize: 15, boxSizing: 'border-box', transition: 'border-color 0.15s', fontFamily: 'inherit' }
const spinnerStyle: React.CSSProperties = { width: 16, height: 16, border: '2px solid rgba(128,128,128,0.35)', borderTopColor: 'currentColor', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }
