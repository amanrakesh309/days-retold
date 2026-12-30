import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BrandMark } from '../components/BrandMark';
import './auth.css';

export function PrivacyPage() {
  useEffect(() => {
    const previous = document.title;
    document.title = 'Privacy · Days Retold';
    return () => { document.title = previous; };
  }, []);
  return <div className="auth-paper">
    <a className="skip-link" href="#privacy-main">Skip to page</a>
    <header className="auth-masthead"><Link className="brand" to="/" aria-label="Days Retold home"><BrandMark/><span className="brand-type"><span>Days Retold</span><span className="brand-tagline">Your days, another way.</span></span></Link><Link className="text-link" to="/login">Sign in</Link></header>
    <main id="privacy-main" className="auth-content privacy-content">
      <p className="eyebrow">YOUR WORDS, YOUR CHOICE</p>
      <h1>Privacy at Days Retold</h1>
      <p className="field-help">Updated 30 December 2026</p>
      <p>Days Retold is maintained by Aman Rakesh. This page explains the account information we keep, where your writing lives and what happens when you choose cloud processing.</p>
      <section><h2>Your account</h2>
        <p>Username/password accounts store your username, display name, a salted password hash, an internal account ID and creation metadata on the app server. Your password is checked using that hash.</p>
        <p>Google sign-in requests only <code>openid</code> and <code>profile</code>. Google sends a sign-in identity and basic profile; Days Retold stores the provider identifier and display name to recognise your writer account. Google tokens are used during sign-in and are not stored in the account database.</p>
        <p>Account information is used for sign-in and to keep writers’ browser workspaces separate. Google and username/password are separate sign-in identities; they are not automatically merged. Use the same method when returning to an existing diary.</p>
      </section>
      <section><h2>Your diary stays in your browser</h2>
        <p>Original memories, drafts, saved stories, chapters and replay audio are stored in this browser’s local database. Signing in does not upload or back up that diary. Other devices, browser profiles and web addresses have separate local storage.</p>
        <p>Use your own browser profile on shared devices. Clearing site data can remove your local writing. The public sample uses fictional material and can be read without an account.</p>
      </section>
      <section><h2>When you choose processing</h2>
        <p>An explicit cloud-processing request sends the selected recording or text through the app server to the configured provider. The public app currently offers Sarvam Saaras transcription under a shared capped allowance. Review the returned transcript before inserting it into your diary.</p>
        <p>Signing in starts no AI request. The server keeps spending and operation metadata separately from accounts; it does not store your diary or recordings as a server diary library. Application logs exclude diary text, recordings, credentials and raw provider responses.</p>
      </section>
      <section><h2>Cookies and hosting</h2>
        <p>Days Retold uses an essential session cookie to keep you signed in and protect account actions. The public app is routed through Vercel to the Oracle-hosted application, where account and spending metadata are kept. Google, Sarvam and hosting providers also process connection or request information under their own policies.</p>
      </section>
      <section><h2>Feedback you choose to send</h2>
        <p>The <Link className="text-link" to="/feedback">feedback page</Link> prepares an email from the feedback you type. Your diary, recordings and account details are not automatically attached. The form stays in memory while this page is open; it is not saved as a server submission or a local diary entry.</p>
        <p>You review and send the draft in your email app. If you send it, your email provider delivers the message and sender details to the maintainer’s inbox, where it may be kept for replies and product improvements. You can use the contact below to request removal of that correspondence.</p>
      </section>
      <section><h2>Control and contact</h2>
        <p>Use Settings to remove the selected local diary workspace from this browser. You can revoke Google access in your Google Account settings; that does not automatically erase an existing Days Retold account or browser diary.</p>
        <p>Account metadata is retained until removed by the maintainer. To request account-data removal or ask about retained backups and privacy, contact <a className="text-link" href="mailto:amanrakesh309@gmail.com">amanrakesh309@gmail.com</a>.</p>
      </section>
      <p><Link className="text-link" to="/sample">Read the fictional sample</Link></p>
    </main>
  </div>;
}
