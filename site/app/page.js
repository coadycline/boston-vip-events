import Link from 'next/link';
import Head from '../components/Head';
import Ticket from '../components/Ticket';
import NightCard from '../components/NightCard';
import InsiderForm from '../components/InsiderForm';
import { CATS, PHONE, dateParts, getEvents, requestHref, sms } from '../lib';

export const revalidate = 3600;

const VENUES = ['TD Garden', 'Fenway Park', 'Gillette Stadium', 'MGM Music Hall', 'Big Night Live', 'Mémoire', 'The Grand'];
const EXPERIENCES = [
  ['celtics', 'Boston Celtics', 'TD Garden', 'Private suites and courtside-level seating.', '/events?cat=Celtics'],
  ['bruins', 'Boston Bruins', 'TD Garden', 'Private suites and premium views above the glass.', '/events?cat=Bruins'],
  ['patriots', 'New England Patriots', 'Gillette Stadium', 'Private suites, club seats and P1 parking.', '/events?cat=Patriots'],
  ['redsox', 'Boston Red Sox', 'Fenway Park', 'Suites and premium seats behind home plate.', '/events?cat=Red%20Sox'],
  ['crowd', 'Major Concerts', 'TD Garden · Fenway · Gillette', 'Floor seats, suites and VIP packages for the biggest tours.', '/events?cat=Concert'],
  ['night-1', 'VIP Nightlife', 'Boston', 'Tables and VIP access at Big Night Live, The Grand, Mémoire, Scorpion and more.', '/nightlife'],
];
const CORPORATE = [
  ['Client entertaining', 'Suites with catering, parking and a private entrance.'],
  ['Season planning', 'Lock in the right games across the season.'],
  ['Groups of any size', 'From 4 seats together to a full suite or a VIP table.'],
];
const OCCASIONS = ['Birthday', 'Bachelor / bachelorette', 'Date night', 'Client entertaining', 'Team outing'];
const STEPS = [
  ['Submit your request', 'Tell us the event or occasion, your guests, your budget and the experience you have in mind.'],
  ['Private sourcing', 'Our team reviews your request and sources available hospitality options through our trusted network.'],
  ['Personalized proposal', 'You receive customized options based on availability, preferences and experience goals, with one all-in total.'],
  ['Experience coordination', 'Once confirmed, our team coordinates the details for your VIP experience, with a person to text on the night.'],
];
const FAQ = [
  ['Are you affiliated with the teams or venues?', 'No. Seats To Suites is an independent event hospitality and concierge company. We are not affiliated with, endorsed by or sponsored by any team, league, artist or venue.'],
  ['Do I pay when I send a request?', 'No. A request is free. Your concierge comes back with personalized options, what’s included and one all-in total in writing, and nothing is charged until you approve.'],
  ['How is my experience delivered?', 'Access is arranged in your name and usually delivered digitally through the team or venue app. Your concierge walks you through every detail and is reachable on the night.'],
  ['What comes with a suite?', 'It depends on the venue and the suite: private seating, in-suite food and drinks, a private entrance and parking are common. Your concierge confirms exactly what’s included before you book.'],
  ['Can you handle groups and corporate events?', 'Yes. Client entertaining, team outings, birthdays and bachelor parties: private suites, premium seating for groups and VIP tables, coordinated by one specialist.'],
  ['How fast will I hear back?', 'Your concierge replies personally by text, call or email, as quickly as possible and fastest for events this week.'],
];

export default function Home() {
  const { events, featured } = getEvents();
  const nights = events.filter((e) => e.category === 'Nightlife');
  const days = [];
  for (const e of events) {
    if (days.at(-1)?.date !== e.date) days.push({ date: e.date, items: [] });
    days.at(-1).items.push(e);
  }
  // Lead with days that have a game, concert or show; nightlife has its own section.
  const cards = days.filter((d) => d.items.some((e) => e.category !== 'Nightlife')).slice(0, 3)
    .map((d) => ({ ...d, lead: d.items.find((e) => e.category !== 'Nightlife') }));
  const f = featured[0];

  return (
    <>
      <section className="hero">
        <div className="hero-art" aria-hidden="true" />
        <div className="hero-in">
          <div className="lockup">
            <p><span>Boston, MA</span><span>20+ Years</span></p>
            <h1>Seats to <br className="m" />Suites</h1>
          </div>
          <Link className="btn hero-btn" href="/request">Request VIP Access</Link>
        </div>
        <div className="marq">
          <p>Where we take you</p>
          <div className="marq-w"><div className="marq-t">{[0, 1].map((k) => <ul key={k} aria-hidden={k === 1}>{VENUES.map((v) => <li key={v}>{v}</li>)}</ul>)}</div></div>
        </div>
      </section>

      <section className="wrap say">
        <h2>Premium event experiences. Curated access. <em>Unforgettable moments.</em></h2>
        <p className="lede">Seats To Suites provides VIP event hospitality, premium seating solutions, private suites, and concierge-level experiences through a trusted network of hospitality partners.</p>
        <dl>
          <div><dt>Years in Boston hospitality</dt><dd>20<i>+</i></dd></div>
          <div><dt>Upcoming events</dt><dd>{events.length}</dd></div>
          <div><dt>Dedicated specialist</dt><dd>1</dd></div>
          <div><dt>Due until you approve a proposal</dt><dd><i>$</i>0</dd></div>
        </dl>
      </section>

      <section className="about" id="concierge">
        <div className="about-art" aria-hidden="true" />
        <div className="wrap about-in">
          <div>
            <Head kicker="About me · Your concierge" title="One person who makes it happen." />
            <blockquote>“I’ve spent 20 years getting people into rooms most never see. Text me the night you want, and I’ll tell you honestly what’s possible.”</blockquote>
            <p className="by"><b>Coady Cline</b> Founder &amp; Lead Concierge</p>
            <ul className="ticks"><li>20+ years in Boston VIP hospitality</li><li>Certified Meeting Professional (CMP)</li><li>Relationships across TD Garden, Fenway Park, Gillette Stadium and Boston’s top rooms</li></ul>
            <div className="btns"><a className="btn" href={sms('Hi Coady, I’d like help planning a night.')}>Text Coady</a><a className="btn ghost" href={`tel:${PHONE}`}>Call</a><a className="btn ghost" href="https://www.instagram.com/theviphost/">@theviphost</a></div>
          </div>
          <img src="/img/concierge.webp" width="560" height="700" alt="Coady Cline in the stands at TD Garden" />
        </div>
      </section>

      <section className="wrap sec" id="experiences">
        <div className="split"><Head kicker="Experiences" title="Choose the night, not just the seat." /><p className="lede right">Suites, courtside, concerts and nights out, each arranged end to end. Not seeing it? Ask; we source what isn’t listed.</p></div>
        <div className="people">
          {EXPERIENCES.map(([img, name, where, text, href]) => (
            <Link key={name} href={href} className="person"><div><img src={`/img/${img}.webp`} alt="" loading="lazy" /></div><h3>{name}</h3><p className="where">{where}</p><p>{text}</p></Link>
          ))}
        </div>
        <Link href="/request" className="suite"><div><p className="where">All venues</p><h3>Luxury Suites</h3><p>Full private suites with catering and in-suite service.</p></div><span className="btn">Ask about this</span></Link>
      </section>

      <section className="occ">
        <div className="occ-art" aria-hidden="true" />
        <div className="wrap">
          <Head center kicker="Build your night" title="Tell me the night.">I’ll handle the seats, suite or table.</Head>
          <ul>{OCCASIONS.map((o) => <li key={o}><Link href={`/request?occasion=${encodeURIComponent(o)}`}>{o}<span aria-hidden="true">→</span></Link></li>)}</ul>
        </div>
      </section>

      <section className="wrap sec" id="events">
        <Head center kicker="Coming up" title="The next big nights">{events.length} upcoming events at TD Garden, Fenway, Gillette and more.</Head>
        <div className="days">
          {cards.map(({ date, items, lead }) => { const d = dateParts(date); return (
            <article className="day" key={date}>
              <div className="day-img"><img className={['Concert', 'Sports', 'Other'].includes(lead.category) ? '' : 'crest'} src={CATS[lead.category].img} alt="" loading="lazy" /><h3>{d.mon} {d.day}</h3><p><b>{d.weekday}</b>{lead.venue}</p></div>
              <ul>{items.slice(0, 5).map((e) => <li key={e.key} style={{ '--c': CATS[e.category].color }}>
                <time>{e.time}</time><div><b>{e.name}</b><p><i />{CATS[e.category].label} · {e.venue}</p></div>
                <Link className="btn sm ghost" href={requestHref(e)} aria-label={`Request ${e.name}, ${d.mon} ${d.day}`}>{e.category === 'Nightlife' ? 'Table' : 'Request'}</Link>
              </li>)}</ul>
            </article>); })}
        </div>
        <p className="mid"><Link className="btn" href="/events">See the full calendar</Link></p>
      </section>

      <section className="wrap sec">
        <Head center kicker="Upcoming VIP opportunities" title="Featured experiences">Every request is sourced privately and confirmed personally, subject to availability.</Head>
        <div className="tickets">
          {f && <Ticket tone="gold" tag={CATS[f.category].label} title={f.name.replace('Boston Celtics vs.', 'Celtics vs.')} listTitle="Requesting now:" items={[...f.seatTypes, `${dateParts(f.date).full}`, f.time]} note="Availability, inclusions and pricing are confirmed personally by your concierge." cta="Request details" href={requestHref(f)} left={f.venue} right={`${dateParts(f.date).day} ${dateParts(f.date).mon}`} />}
          <Ticket tag="Members" title="The Insider List" listTitle="Includes:" items={['First word on private experiences', 'Hosted nights and packages', 'Last-minute nights, by text', 'On-sale heads-up']} cta="Join the list" href="#insider" left="Boston, MA" right="All season" />
        </div>
      </section>

      <section className="wrap sec steps">
        <div className="steps-l"><Head kicker="Private client hospitality" title="How it works">No payment until you approve. Your proposal, with one all-in total, is confirmed in writing first.</Head></div>
        <ol>{STEPS.map(([t, p], i) => <li key={t}><span>{`0${i + 1}`}</span><div><h3>{t}</h3><p>{p}</p></div></li>)}</ol>
      </section>

      <section className="wrap sec">
        <div className="split"><Head kicker="VIP Nightlife" title="Boston nights, on the list" /><p className="lede right">Tables and VIP access at Big Night Live, The Grand, Mémoire, bsmnt and more. Request a VIP table and your host handles the rest.</p></div>
        <div className="bento">{nights.slice(0, 5).map((e) => <NightCard key={e.key} e={e} />)}</div>
        <p className="mid"><Link className="btn ghost" href="/nightlife">All {nights.length} nights</Link></p>
      </section>

      <section className="wrap sec">
        <Head kicker="Corporate & groups" title="Entertain clients like you own the building.">Full suites, blocks of premium seats and VIP tables for client nights, team outings and celebrations, handled start to finish by one concierge.</Head>
        <div className="corp">
          <div className="corp-img"><h3>Plan a group night</h3><Link className="btn" href="/request?occasion=Group%20event">Send details</Link></div>
          {CORPORATE.map(([t, p]) => <article key={t}><h3>{t}</h3><p>{p}</p></article>)}
        </div>
      </section>

      <section className="wrap sec insider" id="insider">
        <div><Head kicker="The Insider List" title="Be first to hear.">Private invitations a few times a season: suite nights, hosted experiences and last-minute opportunities, by text and email.</Head>
          <ul className="ticks"><li>Private experiences and suite nights, shared with the list first.</li><li>Hosted nights, events and packages arranged for list members.</li><li>Same-week experiences, by text, when they come up.</li><li>A note before major tours and events go on sale.</li></ul></div>
        <InsiderForm />
      </section>

      <section className="wrap sec" id="faq">
        <Head center kicker="Good to know" title="Questions, answered." />
        <div className="faq">{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
      </section>
    </>
  );
}
