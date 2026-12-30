import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import { Link, useBeforeUnload } from 'react-router-dom';
import { BrandMark } from '../components/BrandMark';
import { feedbackAddress, feedbackCopy, feedbackEmailUrl, feedbackMessage, type FeedbackFields } from './feedback-email';
import '../accounts/auth.css';
import './feedback.css';

export function FeedbackPage() {
  const [fields, setFields] = useState<FeedbackFields>({ liked: '', difficult: '', ideas: '' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [copying, setCopying] = useState(false);
  const [manualCopy, setManualCopy] = useState(false);
  const firstField = useRef<HTMLTextAreaElement>(null);
  const emailLink = useRef<HTMLAnchorElement>(null);
  const copyField = useRef<HTMLTextAreaElement>(null);
  const handedOff = useRef(false);
  const message = feedbackMessage(fields);

  useEffect(() => {
    const title = document.title;
    const language = document.documentElement.lang;
    document.title = 'Feedback · Days Retold';
    document.documentElement.lang = 'en';
    return () => { document.title = title; document.documentElement.lang = language; };
  }, []);
  useEffect(() => {
    if (manualCopy) { copyField.current?.focus(); copyField.current?.select(); }
  }, [manualCopy]);
  useBeforeUnload(event => {
    if (message && !handedOff.current) { event.preventDefault(); event.returnValue = ''; }
  });

  function update(field: keyof FeedbackFields, value: string) {
    setFields(previous => ({ ...previous, [field]: value }));
    setError(''); setNotice(''); setManualCopy(false); handedOff.current = false;
  }
  function validate() {
    if (message) { setError(''); return true; }
    setError('Add a few words to at least one question before opening or copying your feedback.');
    firstField.current?.focus();
    return false;
  }
  function openDraft(event: FormEvent) {
    event.preventDefault();
    if (!validate()) return;
    handedOff.current = true;
    setNotice('Review and send the draft in your email app. If it doesn’t open, choose Copy feedback.');
    emailLink.current?.click();
  }
  async function copyFeedback() {
    if (copying || !validate()) return;
    setCopying(true);
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(feedbackCopy(message));
      handedOff.current = true;
      setManualCopy(false);
      setNotice('Feedback copied. Paste it into your email app, review it, and send it to the address shown here.');
    } catch {
      setManualCopy(true);
      setNotice('Automatic copying is unavailable. Select and copy the prepared message below, then paste it into your email app.');
    } finally { setCopying(false); }
  }
  function leavePage(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (message && !handedOff.current && !window.confirm('Leave this page? Your feedback isn’t saved here. Copy it first if you want to keep it.')) event.preventDefault();
  }

  return <div className="auth-paper feedback-paper">
    <a className="skip-link" href="#feedback-main">Skip to feedback</a>
    <header className="auth-masthead">
      <Link className="brand" to="/" aria-label="Days Retold home" onClick={leavePage}><BrandMark/><span className="brand-type"><span translate="no">Days Retold</span><span className="brand-tagline">Your days, another way.</span></span></Link>
      <Link className="text-link" to="/" onClick={leavePage}>Back to the app</Link>
    </header>
    <main id="feedback-main" className="feedback-layout" tabIndex={-1}>
      <div className="feedback-illustration" aria-hidden="true"/>
      <section className="feedback-intro" aria-labelledby="feedback-title">
        <p className="eyebrow">A NOTE FROM YOU</p>
        <h1 id="feedback-title">Help improve Days Retold.</h1>
        <p className="intro">Tell us what you liked, what got in the way, or what you’d like to see next.</p>
        <div className="feedback-contact">
          <p>Your feedback goes to Aman, the person building Days Retold.</p>
          <a ref={emailLink} className="text-link" href={feedbackEmailUrl(message)}>{feedbackAddress}</a>
          <p>A draft opens in your email app. You review and send it there.</p>
        </div>
      </section>
      <section className="feedback-card" aria-labelledby="feedback-form-title">
        <h2 id="feedback-form-title">Share feedback</h2>
        <p id="feedback-help" className="feedback-help">Answer any one question, or all three. Up to 600 characters each.</p>
        <form onSubmit={openDraft} aria-describedby="feedback-help feedback-sharing">
          <label htmlFor="feedback-liked">What did you like?</label>
          <textarea ref={firstField} id="feedback-liked" name="liked" autoComplete="off" rows={3} maxLength={600} value={fields.liked} onChange={event => update('liked', event.target.value)} placeholder="A moment or feature you’d like us to keep…" aria-invalid={Boolean(error)} aria-describedby={error ? 'feedback-error' : undefined}/>
          <label htmlFor="feedback-difficult">What didn’t work for you?</label>
          <textarea id="feedback-difficult" name="difficult" autoComplete="off" rows={3} maxLength={600} value={fields.difficult} onChange={event => update('difficult', event.target.value)} placeholder="A confusing step or something that didn’t feel right…"/>
          <label htmlFor="feedback-ideas">What should we improve?</label>
          <textarea id="feedback-ideas" name="ideas" autoComplete="off" rows={3} maxLength={600} value={fields.ideas} onChange={event => update('ideas', event.target.value)} placeholder="One change that would make this better for you…"/>
          <p id="feedback-sharing" className="feedback-sharing">Only what you type here goes into the draft. Please leave out diary entries, passwords and other private details.</p>
          {error && <p id="feedback-error" className="form-error" role="alert">{error}</p>}
          <div className="feedback-actions"><button className="button feedback-primary" type="submit">Open email draft</button><button className="button button--secondary" type="button" onClick={() => void copyFeedback()} disabled={copying}>{copying ? 'Copying…' : 'Copy feedback'}</button></div>
          {notice && <p className="feedback-status" role="status">{notice}</p>}
          {manualCopy && <div className="feedback-manual"><label htmlFor="feedback-prepared">Prepared email text</label><textarea ref={copyField} id="feedback-prepared" name="preparedFeedback" autoComplete="off" readOnly rows={9} value={feedbackCopy(message)}/></div>}
        </form>
        <p className="feedback-privacy"><Link className="text-link" to="/privacy" onClick={leavePage}>Privacy and account data</Link></p>
      </section>
    </main>
  </div>;
}
