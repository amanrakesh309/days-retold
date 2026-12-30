import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BrandMark } from '../components/BrandMark';
import { GoogleMark } from '../components/GoogleMark';
import { useWriter } from './WriterContext';
import './auth.css';

export function safeReturn(value: string | null) {
  if (!value || value.length > 500 || !/^\/(home|today|diary|book|files|settings)(\?|$)/u.test(value)) return '/home';
  return value;
}

export function AuthPage({ registration = false }: { registration?: boolean }) {
  const { session, status, authenticate, refresh } = useWriter();
  const location = useLocation(); const navigate = useNavigate();
  const parameters = new URLSearchParams(location.search);
  const returnTo = safeReturn(parameters.get('returnTo'));
  const [username, setUsername] = useState(''); const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState(''); const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(parameters.get('error') === 'google' ? 'Google sign-in could not be completed. Please try again.' : '');
  async function submit(event: FormEvent) {
    event.preventDefault(); if (busy) return;
    if (registration && (Array.from(password).length < 15 || Array.from(password).length > 128 || password !== confirmation)) {
      setError('Passwords need 15–128 characters and must match.'); return;
    }
    setBusy(true); setError('');
    const fields: Record<string, string> = registration ? { username, displayName, password, confirmation } : { username, password };
    setPassword(''); setConfirmation('');
    try { await authenticate(registration ? 'register' : 'login', fields); navigate(returnTo, { replace: true }); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Sign-in is unavailable. Please try again.'); }
    finally { setBusy(false); }
  }
  const disabled = busy || status !== 'ready' || registration && !session?.registrationAvailable;
  return <div className={`auth-paper auth-entry${registration ? ' auth-entry--registration' : ''}`}>
    <a className="skip-link" href="#auth-main">Skip to page</a>
    <header className="auth-masthead"><Link className="brand" to="/" aria-label="Days Retold home"><BrandMark/><span className="brand-type"><span>Days Retold</span><span className="brand-tagline">Your days, another way.</span></span></Link><Link className="text-link" to="/sample">Read the sample</Link></header>
    <main id="auth-main" className="auth-content auth-stage" tabIndex={-1}>
      <div className="auth-illustration auth-illustration--shore" aria-hidden="true"/>
      <div className="auth-illustration auth-illustration--botanical" aria-hidden="true"/>
      <section className="auth-card" aria-labelledby="auth-title">
        <header className="auth-card-heading">
          <p className="eyebrow">A PLACE FOR YOUR DAYS</p>
          <h1 id="auth-title">{registration ? 'Create your account' : 'Sign in to Days Retold'}</h1>
          <p className="intro">{registration ? 'Keep an everyday memory. Find another way to tell it.' : 'Return to your diary and the book you’re making.'}</p>
        </header>
        <div className="auth-form-area">
        {status === 'loading' && <p role="status">Checking sign-in…</p>}
        {status === 'unavailable' && <p role="alert">Sign-in is unavailable. <button className="quiet-button" onClick={() => void refresh().catch(() => {})}>Try again</button></p>}
        {registration && session && !session.registrationAvailable && <p role="alert">Registration is closed on this installation. You can still sign in to an existing account.</p>}
        {session?.googleAvailable ? <a className="button button--secondary auth-google" href="/oauth2/authorization/google"><GoogleMark/>Continue with Google</a> : <><button className="button button--secondary auth-google" disabled><GoogleMark/>Continue with Google</button><p className="field-help auth-google-help">{status === 'ready' ? 'Google sign-in is not configured on this installation.' : 'Google availability will be checked with the sign-in service.'}</p></>}
        <div className="auth-divider"><span>{registration ? 'or choose a username' : 'or use your username'}</span></div>
        <form onSubmit={event => void submit(event)}>
          {registration && <><label className="field-label" htmlFor="writer-display-name">Your name</label><input id="writer-display-name" name="displayName" autoComplete="name" maxLength={80} value={displayName} onChange={event => setDisplayName(event.target.value)} disabled={disabled}/></>}
          <label className="field-label" htmlFor="writer-username">Username</label>
          <input id="writer-username" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required minLength={3} maxLength={32} pattern="[A-Za-z][A-Za-z0-9._\-]{2,31}" value={username} onChange={event => setUsername(event.target.value)} disabled={disabled} aria-describedby={registration ? 'username-help' : undefined}/>
          {registration && <p id="username-help" className="field-help">3–32 characters. Start with a letter; use letters, numbers, dots, hyphens or underscores.</p>}
          <label className="field-label" htmlFor="writer-password">Password</label>
          <input id="writer-password" name="password" type="password" autoComplete={registration ? 'new-password' : 'current-password'} required value={password} onChange={event => setPassword(event.target.value)} disabled={disabled} aria-describedby={registration ? 'password-help' : undefined}/>
          {registration && <><p id="password-help" className="field-help">Use a unique passphrase of 15–128 characters. Spaces and Unicode are welcome.</p><label className="field-label" htmlFor="writer-confirmation">Confirm password</label><input id="writer-confirmation" name="confirmation" type="password" autoComplete="new-password" required value={confirmation} onChange={event => setConfirmation(event.target.value)} disabled={disabled}/></>}
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button auth-submit" type="submit" disabled={disabled}>{busy ? (registration ? 'Creating account…' : 'Signing in…') : (registration ? 'Create account' : 'Sign in')}</button>
        </form>
        <p className="auth-switch">{registration ? 'Already have an account?' : 'New to Days Retold?'} <Link to={`${registration ? '/login' : '/register'}?returnTo=${encodeURIComponent(returnTo)}`}>{registration ? 'Sign in' : 'Create an account'}</Link></p>
        </div>
      </section>
      <aside className="auth-privacy"><p>Your writing and recordings stay in this browser. Sign-in does not sync, back up or encrypt your diary. Use your own browser profile on shared devices.</p><div className="feedback-links"><Link className="text-link" to="/privacy">Privacy and account data</Link><Link className="text-link" to="/feedback">Share feedback</Link></div></aside>
    </main>
  </div>;
}
