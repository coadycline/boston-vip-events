'use client';
import { useState } from 'react';
import { EMAIL_RE, post } from './post';

const INTERESTS = ['Celtics', 'Bruins', 'Patriots', 'Red Sox', 'Concerts', 'Nightlife'];
export default function InsiderForm() {
  const [state, setState] = useState('form'); const [error, setError] = useState(''); const [bad, setBad] = useState({});
  async function submit(ev) {
    ev.preventDefault(); const f = ev.currentTarget; const fd = new FormData(f); const t = (k) => String(fd.get(k) || '').trim();
    const a = { firstName: t('firstName'), email: t('email'), phone: t('phone'), interests: fd.getAll('interests'), consent: fd.get('consent') === 'on', company: t('company'), source: 'Insider section' };
    const b = {};
    if (!a.firstName) b.firstName = 1; if (!EMAIL_RE.test(a.email)) b.email = 1; if (a.phone.replace(/\D/g, '').length < 10) b.phone = 1; if (!a.consent) b.consent = 1;
    setBad(b); const k = Object.keys(b);
    if (k.length) { setError(k.length === 1 && b.consent ? 'Check the box to get member texts and emails.' : 'Add your first name, email and mobile number.'); f.querySelector(`[name="${k[0]}"]`)?.focus(); return; }
    setError(''); setState('sending');
    try { await post('/api/signup', a); setState('done'); } catch (e) { setError(e.message); setState('form'); }
  }
  if (state === 'done') return <div className="panel done" role="status"><h3>You’re on the list</h3><p>Watch for a text and email from us.</p></div>;
  const field = (name, label, props) => <label className={bad[name] ? 'bad' : ''}><span>{label}</span><input name={name} required aria-invalid={!!bad[name]} {...props} /></label>;
  return (
    <form className="panel form" onSubmit={submit} noValidate>
      {field('firstName', 'First name', { autoComplete: 'given-name', maxLength: 80 })}
      <div className="grid2">{field('email', 'Email', { type: 'email', autoComplete: 'email', maxLength: 200 })}{field('phone', 'Mobile', { type: 'tel', autoComplete: 'tel', maxLength: 30 })}</div>
      <fieldset><legend>Alert me for <small>(optional)</small></legend><div className="picks">{INTERESTS.map((s) => <label key={s}><input type="checkbox" name="interests" value={s} /><span>{s}</span></label>)}</div></fieldset>
      <label className={`check${bad.consent ? ' bad' : ''}`}><input type="checkbox" name="consent" required aria-invalid={!!bad.consent} /><span>By joining, I agree to receive recurring automated marketing texts and emails from Seats To Suites (private experiences and event invitations) at the mobile number and email provided. Consent is not a condition of purchase. Msg frequency varies; msg &amp; data rates may apply. Reply STOP to opt out of texts or HELP for help; unsubscribe from emails anytime. See our <a href="/privacy">Privacy Policy</a> and <a href="/terms">Terms</a>.</span></label>
      <div className="hp" aria-hidden="true"><label>Leave this field empty<input name="company" tabIndex={-1} autoComplete="off" /></label></div>
      <p className="err" role="alert">{error}</p>
      <button className="btn" disabled={state === 'sending'}>{state === 'sending' ? 'Joining…' : 'Join the Insider List'}</button>
    </form>
  );
}
