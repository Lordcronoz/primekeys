'use client'

import { Suspense, useEffect, useRef, useState } from 'react'
import { Eye, EyeOff, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  OAuthProvider,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth'
import { doc, setDoc } from 'firebase/firestore'
import { auth, db } from '@/lib/firebase'
import { notifySignIn } from '@/lib/signInAlert'
import { useAuth } from '@/context/AuthContext'
import { safeNext } from '@/lib/safeNext'

function friendlyError(code: string | undefined): string {
  const map: Record<string, string> = {
    'auth/user-not-found': 'No account found with this email. Try signing up instead.',
    'auth/wrong-password': 'Incorrect password. Please try again or reset it below.',
    'auth/invalid-credential': 'Invalid email or password. Please check both and try again.',
    'auth/email-already-in-use': 'An account with this email already exists. Try signing in instead.',
    'auth/weak-password': 'Password must be at least 8 characters.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/missing-email': 'Please enter your email address.',
    'auth/missing-password': 'Please enter your password.',
    'auth/too-many-requests': 'Too many attempts. Please wait a few minutes and try again.',
    'auth/user-disabled': 'This account has been disabled. Please contact us on WhatsApp.',
    'auth/popup-closed-by-user': 'Sign-in was cancelled before it finished.',
    'auth/cancelled-popup-request': 'Sign-in was cancelled before it finished.',
    'auth/popup-blocked': 'Your browser blocked the sign-in popup. Please allow popups for this site and try again.',
    'auth/account-exists-with-different-credential':
      'An account already exists with this email using a different sign-in method. Please sign in with that method instead.',
    'auth/credential-already-in-use': 'This account is already linked to another user.',
    'auth/operation-not-allowed':
      'This sign-in method is not available right now. Please sign in with email, or contact us on WhatsApp.',
    'auth/unauthorized-domain':
      'Sign-in is not enabled for this web address yet. Please use primekeys.app, or contact us on WhatsApp.',
    'auth/network-request-failed':
      'Network problem. Please check your connection and try again.',
    'auth/internal-error': 'Something went wrong on our side. Please try again in a moment.',
    'auth/invalid-api-key': 'Sign-in is misconfigured right now. Please contact us on WhatsApp.',
    'auth/api-key-not-valid.-please-pass-a-valid-api-key.':
      'Sign-in is misconfigured right now. Please contact us on WhatsApp.',
  }
  return (code && map[code]) || 'Something went wrong. Please try again.'
}

function errorCode(err: unknown): string | undefined {
  return typeof err === 'object' && err !== null && 'code' in err
    ? String((err as { code: unknown }).code)
    : undefined
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function AuthForm() {
  const searchParams = useSearchParams()
  const next = safeNext(searchParams.get('next'))
  const [mode, setMode] = useState<'signin' | 'signup'>(
    searchParams.get('mode') === 'signup' ? 'signup' : 'signin',
  )
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [socialLoading, setSocialLoading] = useState<string | null>(null)
  const [resetLoading, setResetLoading] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [resetSent, setResetSent] = useState(false)
  const [view, setView] = useState<'auth' | 'reset'>(
    searchParams.get('mode') === 'reset' ? 'reset' : 'auth',
  )
  const [resetStep, setResetStep] = useState<'email' | 'code' | 'done'>('email')
  const [otpDigits, setOtpDigits] = useState<string[]>(() => Array(6).fill(''))
  const [otpState, setOtpState] = useState<'idle' | 'success' | 'error'>('idle')
  const [otpShakeKey, setOtpShakeKey] = useState(0)
  const otpRefs = useRef<Array<HTMLInputElement | null>>([])
  const otp = otpDigits.join('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNewPw, setShowNewPw] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const router = useRouter()
  const { user, loading: authLoading, signOut } = useAuth()

  const busy = loading || !!socialLoading || resetLoading

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown(c => Math.max(0, c - 1)), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  const clearOtp = () => {
    setOtpDigits(Array(6).fill(''))
    setOtpState('idle')
  }

  const focusOtpBox = (index: number) => {
    const box = otpRefs.current[Math.max(0, Math.min(5, index))]
    box?.focus()
    box?.select()
  }

  const fillOtpFrom = (start: number, raw: string) => {
    const digits = raw.replace(/\D/g, '')
    if (!digits) return
    setOtpState('idle')
    setOtpDigits(prev => {
      const next = [...prev]
      // A pasted or autofilled full code always fills from the first box.
      const from = digits.length >= 6 ? 0 : start
      digits.slice(0, 6 - from).split('').forEach((d, i) => { next[from + i] = d })
      return next
    })
    const from = digits.length >= 6 ? 0 : start
    focusOtpBox(Math.min(5, from + digits.length))
  }

  const handleOtpChange = (index: number, raw: string) => {
    const digits = raw.replace(/\D/g, '')
    if (!digits) {
      setOtpState('idle')
      setOtpDigits(prev => prev.map((d, i) => (i === index ? '' : d)))
      return
    }
    fillOtpFrom(index, digits)
  }

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      e.preventDefault()
      setOtpState('idle')
      setOtpDigits(prev => prev.map((d, i) => (i === index - 1 ? '' : d)))
      focusOtpBox(index - 1)
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault(); focusOtpBox(index - 1)
    } else if (e.key === 'ArrowRight' && index < 5) {
      e.preventDefault(); focusOtpBox(index + 1)
    } else if (e.key === 'Home') {
      e.preventDefault(); focusOtpBox(0)
    } else if (e.key === 'End') {
      e.preventDefault(); focusOtpBox(5)
    }
  }

  const finish = () => {
    setDone(true)
    router.replace(next)
  }

  const validate = (): string | null => {
    if (mode === 'signup' && !name.trim()) return 'Please enter your full name.'
    if (!EMAIL_RE.test(email.trim())) return 'Please enter a valid email address.'
    if (!password) return 'Please enter your password.'
    if (mode === 'signup' && password.length < 8) return 'Password must be at least 8 characters.'
    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    const problem = validate()
    if (problem) { setError(problem); return }
    setError(null)
    setResetSent(false)
    setLoading(true)
    try {
      if (mode === 'signin') {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password)
        notifySignIn(cred.user)
      } else {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password)
        // The account now exists and the user is signed in. A failure to
        // save the display name must not be reported as a failed sign-up,
        // or retrying would just say the email is already in use.
        try {
          await updateProfile(cred.user, { displayName: name.trim() })
          await setDoc(
            doc(db, 'users', cred.user.uid),
            { name: name.trim(), email: cred.user.email },
            { merge: true },
          )
        } catch (profileErr) {
          console.error('Could not save display name after sign-up:', profileErr)
        }
      }
      finish()
    } catch (err) {
      setError(friendlyError(errorCode(err)))
    } finally {
      setLoading(false)
    }
  }

  const handleSocial = async (provider: 'google' | 'microsoft') => {
    if (busy) return
    setError(null)
    setResetSent(false)
    setSocialLoading(provider)
    try {
      let cred
      if (provider === 'google') {
        const google = new GoogleAuthProvider()
        // Always offer the account chooser, so a shared device does not
        // silently sign in with whoever used it last.
        google.setCustomParameters({ prompt: 'select_account' })
        cred = await signInWithPopup(auth, google)
      } else {
        const msProvider = new OAuthProvider('microsoft.com')
        msProvider.setCustomParameters({ prompt: 'select_account' })
        cred = await signInWithPopup(auth, msProvider)
      }
      notifySignIn(cred.user)
      finish()
    } catch (err) {
      setError(friendlyError(errorCode(err)))
    } finally {
      setSocialLoading(null)
    }
  }

  const openReset = () => {
    setError(null)
    setResetSent(false)
    setResetStep('email')
    clearOtp()
    setNewPassword('')
    setConfirmPassword('')
    setView('reset')
  }

  const backToSignIn = () => {
    setError(null)
    setResetSent(false)
    clearOtp()
    setNewPassword('')
    setConfirmPassword('')
    setPassword('')
    setMode('signin')
    setView('auth')
  }

  const requestResetCode = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (busy || cooldown > 0) return
    if (!EMAIL_RE.test(email.trim())) {
      setError('Please enter a valid email address.')
      document.getElementById('reset-email')?.focus()
      return
    }
    setResetLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/security/password-reset/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.message || 'We could not send a reset code right now. Please try again in a few minutes.')
        return
      }
      setResetSent(true)
      setResetStep('code')
      setCooldown(60)
      setTimeout(() => focusOtpBox(0), 50)
    } catch {
      setError('Network problem. Please check your connection and try again.')
    } finally {
      setResetLoading(false)
    }
  }

  const verifyResetCode = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Enter the 6-digit code from your email.')
      focusOtpBox(Math.max(0, otpDigits.findIndex(d => !d)))
      return
    }
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('The two passwords do not match.')
      return
    }
    setResetLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/security/password-reset/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), otp: otp.trim(), newPassword }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        // Whole-code feedback only. Per-digit feedback would let an
        // attacker learn the code one digit at a time.
        setOtpState('error')
        setOtpShakeKey(k => k + 1)
        setError(data.message || 'That code is incorrect or has expired. Check the code, or request a new one.')
        setTimeout(() => { clearOtp(); focusOtpBox(0) }, 900)
        return
      }
      setOtpState('success')
      setNewPassword('')
      setConfirmPassword('')
      setTimeout(() => { clearOtp(); setResetStep('done') }, 900)
    } catch {
      setError('Network problem. Please check your connection and try again.')
    } finally {
      setResetLoading(false)
    }
  }

  const handleSignOut = async () => {
    setSigningOut(true)
    setError(null)
    try {
      await signOut()
    } finally {
      setSigningOut(false)
    }
  }

  const switchMode = (m: 'signin' | 'signup') => {
    setMode(m)
    setError(null)
    setResetSent(false)
  }

  return (
    <div className="pk-auth" style={{
      minHeight: '100vh',
      display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
      background: 'var(--pk-paper)', color: 'var(--pk-ink)',
      padding: '120px 24px 72px',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    }}>
      <style>{`
        .pk-auth :focus-visible { outline: 3px solid var(--pk-gold-dark); outline-offset: 2px; }
        .pk-auth input::placeholder { color: var(--pk-ink-3); opacity: 1; }
        @keyframes spin { from { transform: rotate(0); } to { transform: rotate(360deg); } }
        @keyframes pk-otp-shake { 0%, 100% { transform: translateX(0); } 20% { transform: translateX(-6px); } 40% { transform: translateX(6px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(4px); } }
        .pk-otp-shake { animation: pk-otp-shake 0.45s ease; }
        @media (prefers-reduced-motion: reduce) { .pk-otp-shake { animation: none; } }
      `}</style>

      <div style={{ width: '100%', maxWidth: 420 }}>
        <Link href="/" aria-label="PrimeKeys home" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', minHeight: 44, marginBottom: 32 }}>
          <span style={{ fontSize: 17, fontWeight: 800, letterSpacing: '-0.02em' }}>
            <span style={{ color: 'var(--pk-gold-dark)' }}>PRIME</span>
            <span style={{ color: 'var(--pk-ink)' }}>KEYS</span>
          </span>
        </Link>

        {done ? (
          <div role="status" style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 15, color: 'var(--pk-ink-2)' }}>
            <div style={spinnerStyle} aria-hidden="true" />
            Signed in. Taking you to your account.
          </div>
        ) : view === 'reset' ? (
          <>
            <h1 style={h1Style}>Reset your password</h1>
            <p style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--pk-ink-2)', margin: '0 0 32px' }}>
              {resetStep === 'done'
                ? 'Your password has been changed. Sign in with your new password.'
                : resetStep === 'code'
                  ? 'Enter the 6-digit code we emailed you, then choose a new password. The code expires in 10 minutes.'
                  : 'Enter your account email and we will send you a 6-digit reset code.'}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {error && (
                <div id="auth-error" role="alert" style={errorBoxStyle}>
                  {error}
                </div>
              )}

              {resetStep === 'done' ? (
                <>
                  <div role="status" style={successBoxStyle}>
                    Password changed. All other sessions have been signed out.
                  </div>
                  <button type="button" onClick={backToSignIn} style={primaryBtnStyle(false)}>
                    Sign in<ArrowRight size={16} aria-hidden="true" />
                  </button>
                </>
              ) : resetStep === 'email' ? (
                <form onSubmit={requestResetCode} noValidate aria-busy={resetLoading} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div>
                    <label htmlFor="reset-email" style={labelStyle}>Email</label>
                    <input id="reset-email" type="email" inputMode="email" autoCapitalize="none" spellCheck={false} value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required autoComplete="email" disabled={busy}
                      style={inputStyle}
                      onFocus={e => (e.currentTarget.style.borderColor = 'var(--pk-gold-dark)')}
                      onBlur={e => (e.currentTarget.style.borderColor = 'var(--pk-line)')}
                    />
                  </div>
                  <button type="submit" disabled={busy} aria-busy={resetLoading} style={primaryBtnStyle(busy)}>
                    {resetLoading ? <div style={spinnerStyle} aria-hidden="true" /> : <>Email me a reset code<ArrowRight size={16} aria-hidden="true" /></>}
                  </button>
                </form>
              ) : (
                <form onSubmit={verifyResetCode} noValidate aria-busy={resetLoading} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {resetSent && (
                    <div role="status" style={successBoxStyle}>
                      If an account exists for {email.trim()}, a reset code is on its way. Check your inbox and spam folder.
                    </div>
                  )}
                  <div>
                    <span id="reset-otp-label" style={labelStyle}>6-digit code</span>
                    <div
                      key={otpShakeKey}
                      role="group"
                      aria-labelledby="reset-otp-label"
                      aria-describedby={error ? 'auth-error' : 'reset-otp-hint'}
                      className={otpState === 'error' ? 'pk-otp-shake' : undefined}
                      style={{ display: 'flex', gap: 8 }}
                    >
                      {otpDigits.map((digit, i) => (
                        <input
                          key={i}
                          ref={el => { otpRefs.current[i] = el }}
                          id={i === 0 ? 'reset-otp' : undefined}
                          type="text"
                          inputMode="numeric"
                          autoComplete={i === 0 ? 'one-time-code' : 'off'}
                          pattern="[0-9]*"
                          maxLength={i === 0 ? 6 : 1}
                          value={digit}
                          onChange={e => handleOtpChange(i, e.target.value)}
                          onKeyDown={e => handleOtpKeyDown(i, e)}
                          onPaste={e => { e.preventDefault(); fillOtpFrom(i, e.clipboardData.getData('text')) }}
                          onFocus={e => e.currentTarget.select()}
                          aria-label={`Digit ${i + 1} of 6`}
                          aria-invalid={otpState === 'error' || undefined}
                          required
                          disabled={busy || otpState !== 'idle'}
                          style={{
                            flex: 1, minWidth: 0, height: 56, padding: 0,
                            textAlign: 'center', fontSize: 22, fontWeight: 700,
                            background: otpState === 'success'
                              ? 'var(--pk-green-bg)'
                              : otpState === 'error'
                                ? 'var(--pk-red-bg)'
                                : digit ? 'color-mix(in srgb, var(--pk-gold-dark) 8%, var(--pk-card))' : 'var(--pk-card)',
                            border: `1.5px solid ${otpState === 'success' ? 'var(--pk-green)' : otpState === 'error' ? 'var(--pk-red)' : digit ? 'var(--pk-gold-dark)' : 'var(--pk-line)'}`,
                            borderRadius: 12,
                            color: otpState === 'success' ? 'var(--pk-green)' : otpState === 'error' ? 'var(--pk-red)' : 'var(--pk-ink)',
                            boxSizing: 'border-box', fontFamily: 'inherit',
                            transition: 'border-color 0.15s, background 0.15s, color 0.15s',
                          }}
                        />
                      ))}
                    </div>
                    <p id="reset-otp-hint" role="status" style={{ fontSize: 13, color: otpState === 'success' ? 'var(--pk-green)' : 'var(--pk-ink-3)', margin: '8px 0 0' }}>
                      {otpState === 'success' ? 'Code accepted.' : 'Paste the code or type it digit by digit.'}
                    </p>
                  </div>
                  <div>
                    <label htmlFor="reset-new-password" style={labelStyle}>New password</label>
                    <div style={{ position: 'relative' }}>
                      <input id="reset-new-password" type={showNewPw ? 'text' : 'password'} value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="••••••••" required autoComplete="new-password" disabled={busy}
                        aria-describedby="reset-password-hint"
                        style={{ ...inputStyle, paddingRight: 52 }}
                        onFocus={e => (e.currentTarget.style.borderColor = 'var(--pk-gold-dark)')}
                        onBlur={e => (e.currentTarget.style.borderColor = 'var(--pk-line)')}
                      />
                      <button type="button" onClick={() => setShowNewPw(!showNewPw)} aria-label={showNewPw ? 'Hide password' : 'Show password'} aria-pressed={showNewPw} style={{ position: 'absolute', right: 4, top: '50%', transform: 'translateY(-50%)', width: 44, height: 44, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--pk-ink-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, fontFamily: 'inherit' }}>
                        {showNewPw ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                      </button>
                    </div>
                    <p id="reset-password-hint" style={{ fontSize: 13, color: 'var(--pk-ink-3)', margin: '8px 0 0' }}>
                      At least 8 characters.
                    </p>
                  </div>
                  <div>
                    <label htmlFor="reset-confirm-password" style={labelStyle}>Confirm new password</label>
                    <input id="reset-confirm-password" type={showNewPw ? 'text' : 'password'} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="••••••••" required autoComplete="new-password" disabled={busy}
                      style={inputStyle}
                      onFocus={e => (e.currentTarget.style.borderColor = 'var(--pk-gold-dark)')}
                      onBlur={e => (e.currentTarget.style.borderColor = 'var(--pk-line)')}
                    />
                  </div>
                  <button type="submit" disabled={busy} aria-busy={resetLoading} style={primaryBtnStyle(busy)}>
                    {resetLoading ? <div style={spinnerStyle} aria-hidden="true" /> : <>Set new password<ArrowRight size={16} aria-hidden="true" /></>}
                  </button>
                  <div style={{ textAlign: 'center' }}>
                    <button type="button" onClick={() => requestResetCode()} disabled={busy || cooldown > 0} style={{ fontSize: 14, fontWeight: 600, color: cooldown > 0 ? 'var(--pk-ink-3)' : 'var(--pk-gold-dark)', background: 'none', border: 'none', cursor: busy || cooldown > 0 ? 'not-allowed' : 'pointer', padding: '0 2px', minHeight: 44, fontFamily: 'inherit' }}>
                      {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
                    </button>
                  </div>
                </form>
              )}

              {resetStep !== 'done' && (
                <p style={{ textAlign: 'center', fontSize: 14, color: 'var(--pk-ink-2)', margin: '8px 0 0' }}>
                  Remembered it?{' '}
                  <button type="button" onClick={backToSignIn} style={{ color: 'var(--pk-gold-dark)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 14, padding: 0, minHeight: 44, fontFamily: 'inherit' }}>
                    Back to sign in
                  </button>
                </p>
              )}
            </div>
          </>
        ) : authLoading ? (
          <div role="status" style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 15, color: 'var(--pk-ink-2)' }}>
            <div style={spinnerStyle} aria-hidden="true" />
            Checking your session.
          </div>
        ) : user && !busy ? (
          <>
            <h1 style={h1Style}>You are signed in</h1>
            <p style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--pk-ink-2)', margin: '0 0 32px' }}>
              {user.email ? <>Signed in as <strong style={{ color: 'var(--pk-ink)' }}>{user.email}</strong>.</> : 'You already have an active session.'}
            </p>
            {error && <div role="alert" style={{ ...errorBoxStyle, marginBottom: 16 }}>{error}</div>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <button type="button" onClick={() => router.replace(next)} style={primaryBtnStyle(false)}>
                Continue to your account<ArrowRight size={16} aria-hidden="true" />
              </button>
              <button type="button" onClick={handleSignOut} disabled={signingOut} aria-busy={signingOut} style={ghostBtnStyle}>
                {signingOut ? 'Signing out.' : 'Sign out and use a different account'}
              </button>
            </div>
          </>
        ) : (
          <>
            <h1 style={h1Style}>
              {mode === 'signin' ? 'Welcome back' : 'Create account'}
            </h1>
            <p style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--pk-ink-2)', margin: '0 0 32px' }}>
              {mode === 'signin' ? 'Sign in to manage your subscriptions.' : 'Create an account to manage your subscriptions.'}
            </p>

            {/* Mode tabs */}
            <div role="tablist" aria-label="Sign in or sign up" style={{ display: 'flex', gap: 28, borderBottom: '1px solid var(--pk-line)', marginBottom: 28 }}>
              {(['signin', 'signup'] as const).map(m => (
                <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => switchMode(m)} style={{
                  minHeight: 44, padding: '0 2px', border: 'none', background: 'transparent',
                  borderBottom: mode === m ? '2px solid var(--pk-gold-dark)' : '2px solid transparent',
                  marginBottom: -1,
                  fontSize: 15, fontWeight: mode === m ? 700 : 500, cursor: 'pointer', fontFamily: 'inherit',
                  color: mode === m ? 'var(--pk-ink)' : 'var(--pk-ink-2)',
                }}>
                  {m === 'signin' ? 'Sign in' : 'Sign up'}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {resetSent && (
                <div role="status" style={successBoxStyle}>
                  If an account exists for this email, a reset code is on its way. Check your inbox and spam folder.
                </div>
              )}
              {error && (
                <div id="auth-error" role="alert" style={errorBoxStyle}>
                  {error}
                </div>
              )}

              {/* Social buttons */}
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" onClick={() => handleSocial('google')} disabled={busy} aria-label="Continue with Google" aria-busy={socialLoading === 'google'}
                  style={socialBtnStyle(busy)}
                  onMouseEnter={e => { if (!busy) (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--pk-ink-3)' }}
                  onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--pk-line)'}
                >
                  {socialLoading === 'google' ? <div style={spinnerStyle} aria-hidden="true" /> : (
                    <><svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true"><path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.716v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"/><path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.185l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18z"/><path fill="#FBBC05" d="M3.964 10.706c-.18-.54-.282-1.117-.282-1.706s.102-1.166.282-1.706V4.962H.957C.347 6.175 0 7.55 0 9s.348 2.825.957 4.038l3.007-2.332z"/><path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.962L3.964 6.294C4.672 4.167 6.656 3.58 9 3.58z"/></svg>Google</>
                  )}
                </button>

                <button type="button" onClick={() => handleSocial('microsoft')} disabled={busy} aria-label="Continue with Microsoft" aria-busy={socialLoading === 'microsoft'}
                  style={socialBtnStyle(busy)}
                  onMouseEnter={e => { if (!busy) (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--pk-ink-3)' }}
                  onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--pk-line)'}
                >
                  {socialLoading === 'microsoft' ? <div style={spinnerStyle} aria-hidden="true" /> : (
                    <><svg width="16" height="16" viewBox="0 0 21 21" aria-hidden="true"><rect x="1" y="1" width="9" height="9" fill="#f25022"/><rect x="11" y="1" width="9" height="9" fill="#7fba00"/><rect x="1" y="11" width="9" height="9" fill="#00a4ef"/><rect x="11" y="11" width="9" height="9" fill="#ffb900"/></svg>Microsoft</>
                  )}
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }} aria-hidden="true">
                <div style={{ flex: 1, height: 1, background: 'var(--pk-line)' }} />
                <span style={{ fontSize: 13, color: 'var(--pk-ink-3)' }}>or</span>
                <div style={{ flex: 1, height: 1, background: 'var(--pk-line)' }} />
              </div>

              <form onSubmit={handleSubmit} noValidate aria-busy={loading} aria-describedby={error ? 'auth-error' : undefined} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {mode === 'signup' && (
                  <div>
                    <label htmlFor="auth-name" style={labelStyle}>Full name</label>
                    <input id="auth-name" type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Your full name" autoComplete="name" required disabled={busy}
                      style={inputStyle}
                      onFocus={e => (e.currentTarget.style.borderColor = 'var(--pk-gold-dark)')}
                      onBlur={e => (e.currentTarget.style.borderColor = 'var(--pk-line)')}
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email" style={labelStyle}>Email</label>
                  <input id="auth-email" type="email" inputMode="email" autoCapitalize="none" spellCheck={false} value={email} onChange={e => { setEmail(e.target.value); setResetSent(false) }} placeholder="you@example.com" required autoComplete="email" disabled={busy}
                    style={inputStyle}
                    onFocus={e => (e.currentTarget.style.borderColor = 'var(--pk-gold-dark)')}
                    onBlur={e => (e.currentTarget.style.borderColor = 'var(--pk-line)')}
                  />
                </div>

                <div>
                  <label htmlFor="auth-password" style={labelStyle}>Password</label>
                  <div style={{ position: 'relative' }}>
                    <input id="auth-password" type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} disabled={busy}
                      aria-describedby={mode === 'signup' ? 'auth-password-hint' : undefined}
                      style={{ ...inputStyle, paddingRight: 52 }}
                      onFocus={e => (e.currentTarget.style.borderColor = 'var(--pk-gold-dark)')}
                      onBlur={e => (e.currentTarget.style.borderColor = 'var(--pk-line)')}
                    />
                    <button type="button" onClick={() => setShowPw(!showPw)} aria-label={showPw ? 'Hide password' : 'Show password'} aria-pressed={showPw} style={{ position: 'absolute', right: 4, top: '50%', transform: 'translateY(-50%)', width: 44, height: 44, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--pk-ink-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, fontFamily: 'inherit' }}>
                      {showPw ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                    </button>
                  </div>
                  {mode === 'signup' && (
                    <p id="auth-password-hint" style={{ fontSize: 13, color: 'var(--pk-ink-3)', margin: '8px 0 0' }}>
                      At least 6 characters.
                    </p>
                  )}
                </div>

                {mode === 'signin' && (
                  <div style={{ textAlign: 'right', marginTop: -6 }}>
                    <button type="button" onClick={openReset} disabled={busy} aria-busy={resetLoading} style={{ fontSize: 14, fontWeight: 600, color: 'var(--pk-gold-dark)', background: 'none', border: 'none', cursor: busy ? 'not-allowed' : 'pointer', padding: '0 2px', minHeight: 44, fontFamily: 'inherit' }}>
                      Forgot password?
                    </button>
                  </div>
                )}

                <button type="submit" disabled={busy} aria-busy={loading} style={primaryBtnStyle(busy)}
                  onMouseEnter={e => { if (!busy) (e.currentTarget as HTMLButtonElement).style.opacity = '0.88' }}
                  onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.opacity = '1'}
                >
                  {loading ? <div style={spinnerStyle} aria-hidden="true" /> : <>{mode === 'signin' ? 'Sign in' : 'Create account'}<ArrowRight size={16} aria-hidden="true" /></>}
                </button>
              </form>

              <p style={{ textAlign: 'center', fontSize: 14, color: 'var(--pk-ink-2)', margin: '8px 0 0' }}>
                Questions?{' '}
                <a href="https://wa.me/918111956481" target="_blank" rel="noreferrer" style={{ color: 'var(--pk-gold-dark)', textDecoration: 'none', fontWeight: 600, display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>
                  WhatsApp us
                </a>
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default function AuthPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: '100vh', background: 'var(--pk-paper)', color: 'var(--pk-ink-2)', padding: '120px 24px 72px', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}>
        <div role="status" style={{ maxWidth: 420, margin: '0 auto', display: 'flex', alignItems: 'center', gap: 12, fontSize: 15 }}>
          <div style={spinnerStyle} aria-hidden="true" />
          Loading sign in.
        </div>
      </div>
    }>
      <AuthForm />
    </Suspense>
  )
}

const h1Style: React.CSSProperties = { fontSize: 32, fontWeight: 700, color: 'var(--pk-ink)', letterSpacing: '-0.03em', margin: '0 0 8px' }
const labelStyle: React.CSSProperties = { fontSize: 13, fontWeight: 600, color: 'var(--pk-ink)', display: 'block', marginBottom: 8 }
const inputStyle: React.CSSProperties = { width: '100%', height: 48, padding: '0 16px', background: 'var(--pk-card)', border: '1px solid var(--pk-line)', borderRadius: 12, color: 'var(--pk-ink)', fontSize: 15, boxSizing: 'border-box', transition: 'border-color 0.15s', fontFamily: 'inherit' }
const spinnerStyle: React.CSSProperties = { width: 16, height: 16, flexShrink: 0, border: '2px solid color-mix(in srgb, currentColor 30%, transparent)', borderTopColor: 'currentColor', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }
const errorBoxStyle: React.CSSProperties = { padding: '12px 16px', background: 'color-mix(in srgb, var(--pk-red) 8%, transparent)', border: '1px solid color-mix(in srgb, var(--pk-red) 35%, transparent)', borderRadius: 12, fontSize: 14, lineHeight: 1.5, color: 'var(--pk-red)' }
const successBoxStyle: React.CSSProperties = { padding: '12px 16px', background: 'color-mix(in srgb, var(--pk-green) 10%, transparent)', border: '1px solid color-mix(in srgb, var(--pk-green) 35%, transparent)', borderRadius: 12, fontSize: 14, lineHeight: 1.5, color: 'var(--pk-green)' }
const ghostBtnStyle: React.CSSProperties = { minHeight: 52, width: '100%', background: 'transparent', color: 'var(--pk-ink)', border: '1px solid var(--pk-line)', borderRadius: 980, fontSize: 15, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }

function socialBtnStyle(busy: boolean): React.CSSProperties {
  return { flex: 1, minHeight: 48, background: 'var(--pk-card)', border: '1px solid var(--pk-line)', borderRadius: 980, cursor: busy ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, color: 'var(--pk-ink)', fontSize: 14, fontWeight: 600, fontFamily: 'inherit', transition: 'border-color 0.15s', opacity: busy ? 0.65 : 1 }
}

function primaryBtnStyle(busy: boolean): React.CSSProperties {
  return {
    minHeight: 52, width: '100%', marginTop: 4,
    background: busy ? 'var(--pk-ink-3)' : 'var(--pk-ink)',
    color: 'var(--pk-on-primary, #ffffff)', border: '1px solid var(--pk-ink)', borderRadius: 980,
    fontSize: 16, fontWeight: 600, cursor: busy ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
    transition: 'opacity 0.15s',
  }
}
