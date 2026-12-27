'use client';
import { useEffect, useRef, useState } from 'react';
import { dateParts, sms } from '../lib';
import { EMAIL_RE, post, source } from './post';

const SEATING = ['Full Suite', 'Individual Suite Ticket', 'Loge', 'Balcony', 'VIP', 'Floor', 'Boardroom', 'Putnam Club', 'Exclusive', '100 Level', '200 Level', '300 Level', 'All Inclusive', 'Home Plate', 'Field Box', 'Right Field', 'Left Field'];
const BUDGETS = ['Under $500', '$500–$1,000', '$1,000–$2,500', '$2,500–$5,000', '$5,000+', 'Not sure yet'];
const MSG = { firstName: 'Please enter your first name.', lastName: 'Please enter your last name.', phone: 'Please enter a mobile number we can text or call.', email: 'Please enter a valid email.', eventSelect: 'Please choose the night you want a table for.', smsConsent: 'Please check the box to agree to text and email updates.' };

export default function RequestForm({ events, initialKey = '', table = false, occasion = '' }) {
  const options = table ? events.filter((e) => e.category === 'Nightlife') : events;
  const [key, setKey] = useState(options.some((e) => e.key === initialKey) ? initialKey : '');
  const [qty, setQty] = useState(table ? 4 : 2);
  const [bad, setBad] = useState({}); const [error, setError] = useState(''); const [state, setState] = useState('form');
  const started = useRef(0); const form = useRef(null);
  useEffect(() => { started.current = Date.now(); }, []);
  const picked = options.find((e) => e.key === key);

  async function submit(ev) {
    ev.preventDefault();
    const fd = new FormData(form.current); const v = Object.fromEntries(fd.entries());
    const b = {};
    if (!v.firstName.trim()) b.firstName = 1;
    if (!v.lastName.trim()) b.lastName = 1;
    if (v.phone.replace(/\D/g, '').length < 10) b.phone = 1;
    if (!EMAIL_RE.test(v.email.trim())) b.email = 1;
    if (table && !key) b.eventSelect = 1;
    if (v.smsConsent !== 'on') b.smsConsent = 1;
    setBad(b);
    const first = Object.keys(MSG).find((k) => b[k]);
    if (first) { setError(MSG[first]); form.current.querySelector(`[name="${first}"]`)?.focus(); return; }
    setError(''); setState('sending');
    try {
      await post('/api/inquiry', { ...v, seating: table ? 'VIP Table' : fd.getAll('seating'), budget: v.budget || '', quantity: qty, eventKey: key, eventName: picked?.name || '', eventDate: picked?.date || '', venue: picked?.venue || '', smsConsent: true, source: source(), elapsedMs: Date.now() - started.current });
      setState('done');
    } catch (e) { setError(e.message); setState('form'); }
  }

  if (state === 'done') return (
    <div className="panel done" role="status"><h2>Request received</h2><p>Your concierge will reply personally by text, call or email. Nothing is charged until you approve.</p><a className="btn" href={sms('Hi Coady, I just sent a request.')}>Text Coady</a></div>
  );
  const field = (name, label, props) => <label className={bad[name] ? 'bad' : ''}><span>{label}</span><input name={name} required aria-invalid={!!bad[name]} {...props} /></label>;
  return (
    <form className="panel form" ref={form} onSubmit={submit} noValidate>
      <h2>{table ? 'Request VIP Table' : 'Request VIP Access'}</h2>
      <p className="meta">Tell us what you’re looking for and we’ll source it.</p>
      <div className="grid2">
        {field('firstName', 'First name', { autoComplete: 'given-name', maxLength: 80 })}
        {field('lastName', 'Last name', { autoComplete: 'family-name', maxLength: 80 })}
        {field('email', 'Email', { type: 'email', autoComplete: 'email', maxLength: 200 })}
        {field('phone', 'Mobile phone', { type: 'tel', autoComplete: 'tel', maxLength: 30 })}
        <label className={`full${bad.eventSelect ? ' bad' : ''}`}><span>{table ? 'Night' : 'Event'}</span>
          <select name="eventSelect" value={key} aria-invalid={!!bad.eventSelect} onChange={(e) => setKey(e.target.value)}>
            <option value="">{table ? 'Choose a night' : 'Not listed / any event. I’ll describe it below'}</option>
            {options.map((e) => { const d = dateParts(e.date); return <option key={e.key} value={e.key}>{d.mon} {d.day} · {e.name}</option>; })}
          </select></label>
        <div className="qty"><span id="ql">Guests</span><div role="group" aria-labelledby="ql">
          <button type="button" aria-label="Fewer guests" onClick={() => setQty(Math.max(1, qty - 1))}>−</button><output aria-live="polite">{qty}</output><button type="button" aria-label="More guests" onClick={() => setQty(Math.min(500, qty + 1))}>+</button></div></div>
        {!table && <label><span>Total budget</span><select name="budget" defaultValue=""><option value="">Select a budget</option>{BUDGETS.map((b) => <option key={b}>{b}</option>)}</select></label>}
      </div>
      {!table && <fieldset><legend>Seating <small>Tap any. None means best available.</small></legend><div className="picks">{SEATING.map((s) => <label key={s}><input type="checkbox" name="seating" value={s} /><span>{s}</span></label>)}</div></fieldset>}
      <label><span>Special requests (optional)</span><textarea name="notes" rows="3" maxLength={1500} placeholder="Celebration, parking, catering, seat location…" defaultValue={occasion ? `Occasion: ${occasion}` : ''} /></label>
      <label className={`check${bad.smsConsent ? ' bad' : ''}`}><input type="checkbox" name="smsConsent" required aria-invalid={!!bad.smsConsent} /><span>I agree to receive text messages and emails from Seats To Suites about this request and future invitations, including marketing messages, at the number and email above. Msg frequency varies; msg &amp; data rates may apply. Reply STOP to opt out of texts, HELP for help, or unsubscribe from emails at any time. See our <a href="/privacy" target="_blank" rel="noopener">Privacy Policy</a> and <a href="/terms" target="_blank" rel="noopener">Terms</a>.</span></label>
      <div className="hp" aria-hidden="true"><label>Leave this field empty<input name="company" tabIndex={-1} autoComplete="off" /></label></div>
      <p className="err" role="alert">{error}</p>
      <button className="btn" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : table ? 'Request VIP Table' : 'Request VIP Access'}</button>
      <p className="note">No payment now. A concierge confirms availability and pricing before anything is booked.</p>
    </form>
  );
}
