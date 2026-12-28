'use client'
import { Ninja } from '@/components/ninja'
import { useState, type FormEvent } from 'react'
import { Eye, EyeOff, ArrowRight } from 'lucide-react'
import { emailLogin, googleLogin, resetPassword } from '@/lib/firebase-client'
import { useReader } from './reader'

type Mode = 'login' | 'register' | 'reset'
const errors: Record<string, string> = {
  'auth/invalid-email': 'Check the email address and try again.',
  'auth/invalid-credential': 'The email or password is incorrect.',
  'auth/invalid-login-credentials': 'The email or password is incorrect.',
  'auth/email-already-in-use': 'That email is registered. Sign in or reset your password.',
  'auth/weak-password': 'Use at least 8 characters for your password.',
  'auth/too-many-requests': 'Too many attempts. Wait a few minutes before trying again.',
  'auth/network-request-failed': 'Check your connection and try again.',
  'auth/popup-blocked': 'Allow pop-ups for this site or sign in by email.',
  'auth/unauthorized-domain': 'Google sign-in is available on comic-theorem.vercel.app.',
  'auth/account-exists-with-different-credential': 'Please use your original sign-in method.',
}
export function Account() {
  const { setAccount, notify } = useReader()
  const [mode, setMode] = useState<Mode>('login')
  const [pending, setPending] = useState(false)
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [visible, setVisible] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const login = mode === 'login',
    reset = mode === 'reset'
  function switchTo(next: Mode) {
    setMode(next)
    setPass('')
    setMessage('')
    setError('')
    setVisible(false)
  }
  async function perform(google = false) {
    if (pending) return
    setPending(true)
    setError('')
    setMessage('')
    try {
      if (!google && reset) {
        await resetPassword(email.trim())
        setMessage('If this email has an account, check your inbox for a reset link.')
        return
      }
      if (google) await googleLogin()
      else await emailLogin(email.trim(), pass, !login)
      setAccount(false)
      notify(!login && !google ? 'Account created' : 'Signed in')
    } catch (err) {
      const code = (err as { code?: string }).code || ''
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request')
        setError(errors[code] || 'Could not complete that request. Try again.')
    } finally {
      setPending(false)
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    void perform()
  }
  return (
    <form className="auth-form" onSubmit={submit}>
      <div className="eyebrow">Comic Theorem</div>
      <h2 id="dialog-title">{reset ? 'Reset password' : login ? 'Sign in' : 'Create account'}</h2>
      <p>
        {reset
          ? 'Enter the address you use to sign in.'
          : 'Use your reader profile. Books and progress are saved for this account on this browser.'}
      </p>
      {!reset && (
        <>
          <button type="button" className="btn google" disabled={pending} onClick={() => perform(true)}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.52 12.27c0-.8-.07-1.57-.2-2.32H12v4.39h6.47a5.6 5.6 0 0 1-2.4 3.65v3h3.89c2.28-2.1 3.56-5.2 3.56-8.72Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.07 7.96-2.99l-3.89-3.02c-1.07.72-2.45 1.14-4.07 1.14a7.2 7.2 0 0 1-6.77-4.97H1.22v3.11A12 12 0 0 0 12 24Z"
              />
              <path fill="#FBBC05" d="M5.23 14.16a7.12 7.12 0 0 1 0-4.32V6.73H1.22a12 12 0 0 0 0 10.54Z" />
              <path
                fill="#EA4335"
                d="M12 4.87a6.5 6.5 0 0 1 4.6 1.8l3.46-3.46A11.6 11.6 0 0 0 12 0 12 12 0 0 0 1.22 6.73l4.01 3.11A7.2 7.2 0 0 1 12 4.87Z"
              />
            </svg>
            Continue with Google
          </button>
          <div className="or">or</div>
        </>
      )}
      <label htmlFor="auth-email">Email</label>
      <input
        id="auth-email"
        type="email"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@example.com"
      />
      {!reset && (
        <>
          <label htmlFor="auth-pass">Password</label>
          <div className="pass">
            <input
              id="auth-pass"
              type={visible ? 'text' : 'password'}
              required
              minLength={login ? 1 : 8}
              placeholder={login ? 'Your password' : 'At least 8 characters'}
              autoComplete={login ? 'current-password' : 'new-password'}
              value={pass}
              onChange={(e) => setPass(e.target.value)}
            />
            <button
              type="button"
              className="icon"
              aria-label={visible ? 'Hide password' : 'Show password'}
              onClick={() => setVisible(!visible)}
            >
              {visible ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {login && (
            <button type="button" className="auth-link" disabled={pending} onClick={() => switchTo('reset')}>
              Forgot password?
            </button>
          )}
        </>
      )}
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
      <button className="btn primary" disabled={pending}>
        {reset ? 'Send reset link' : login ? 'Sign in' : 'Create account'}
        {pending ? <Ninja size="icon" /> : <ArrowRight size={17} />}
      </button>
      <div className="switch-account">
        {login ? 'New here? ' : reset ? '' : 'Already a member? '}
        <button
          type="button"
          className="auth-link"
          disabled={pending}
          onClick={() => switchTo(login ? 'register' : 'login')}
        >
          {login ? 'Create account' : reset ? 'Back to sign in' : 'Sign in'}
        </button>
      </div>
    </form>
  )
}
