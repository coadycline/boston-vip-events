import Link from 'next/link';
import { EMAIL, PHONE, PHONE_LABEL, dateParts, getEvents, requestHref, sms } from '../lib';

export default function Footer() {
  const { events } = getEvents();
  const next = events.find((e) => ['Celtics', 'Bruins', 'Patriots', 'Red Sox'].includes(e.category));
  const d = next && dateParts(next.date);
  return (
    <footer className="foot">
      <div className="foot-art" aria-hidden="true" />
      <div className="wrap foot-cta">
        <div>
          <h2>Tell us the occasion.<br />We’ll handle the rest.</h2>
          <p className="lede">Share the event, your guests and the experience you have in mind. Your specialist comes back with personalized options.</p>
          <div className="btns">
            <Link className="btn" href="/request">Request VIP Access</Link>
            <a className="btn ghost" href={sms('Hi Coady, I’m planning an event.')}>Text your specialist</a>
          </div>
        </div>
        {next && (
          <Link className="next" href={requestHref(next)}>
            <span><b>{next.name}</b><small>{next.time} · {next.venue}</small></span>
            <span className="cal"><i>{d.mon}</i><b>{d.day}</b><small>{d.wd}</small></span>
          </Link>
        )}
      </div>
      <div className="wrap foot-links">
        <div>
          <Link href="/events">Event calendar</Link><Link href="/nightlife">Nightlife</Link><Link href="/#faq">FAQ</Link>
          <Link href="/ai">Use with Claude or ChatGPT</Link><a href="https://seatstosuites.com/partners">Partner login</a>
        </div>
        <div>
          <a href={`tel:${PHONE}`}>{PHONE_LABEL}</a><a href={`mailto:${EMAIL}`}>Email</a>
          <a href="https://instagram.com/seatstosuites">Instagram</a><a href="https://www.instagram.com/theviphost/">@theviphost</a>
          <a href="https://facebook.com/seatstosuites">Facebook</a><a href="https://tiktok.com/@viphost">TikTok</a>
        </div>
      </div>
      <div className="wrap legal">
        <p>Seats To Suites is a premium event hospitality and concierge service provider. Event experiences are sourced through a network of hospitality partners and third-party providers. Availability, pricing, and access are subject to provider confirmation and event-specific conditions.</p>
        <p>© {new Date().getFullYear()} STS Hospitality Group LLC. Seats To Suites and TheVIPHost are trade names of STS Hospitality Group LLC. Not affiliated with, endorsed by, or sponsored by any team, league, artist or venue named on this site. All trademarks belong to their respective owners.</p>
        <p><Link href="/privacy">Privacy Policy</Link> <Link href="/terms">Terms</Link></p>
      </div>
    </footer>
  );
}
