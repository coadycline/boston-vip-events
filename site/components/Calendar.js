'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import EventRow from './EventRow';
import { CATS, dateParts } from '../lib';

const PAGE = 40;
export default function Calendar({ events, featuredKeys, initialCat = '' }) {
  const [q, setQ] = useState(''); const [cat, setCat] = useState(initialCat in CATS ? initialCat : '');
  const [venue, setVenue] = useState(''); const [n, setN] = useState(PAGE);
  const venues = useMemo(() => [...new Set(events.map((e) => e.venue))].sort(), [events]);
  const list = useMemo(() => {
    const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const words = plain(q).split(/\s+/).filter(Boolean);
    return events.filter((e) => (!cat || e.category === cat) && (!venue || e.venue === venue) && words.every((w) => plain(`${e.name} ${e.venue} ${dateParts(e.date).monthYear}`).includes(w)));
  }, [events, q, cat, venue]);
  const months = [];
  for (const e of list.slice(0, n)) { const m = dateParts(e.date).monthYear; if (months.at(-1)?.m !== m) months.push({ m, items: [] }); months.at(-1).items.push(e); }
  const set = (f) => (v) => { f(v); setN(PAGE); };
  return (
    <div className="calendar">
      <div className="filters">
        <input type="search" aria-label="Search events" placeholder="Search a team, artist or venue" value={q} onChange={(e) => set(setQ)(e.target.value)} />
        <select aria-label="Venue" value={venue} onChange={(e) => set(setVenue)(e.target.value)}><option value="">All venues</option>{venues.map((v) => <option key={v}>{v}</option>)}</select>
      </div>
      <div className="chips" role="group" aria-label="Filter by type">
        <button type="button" aria-pressed={!cat} onClick={() => set(setCat)('')}>All</button>
        {Object.entries(CATS).map(([k, c]) => <button key={k} type="button" aria-pressed={cat === k} style={{ '--c': c.color }} onClick={() => set(setCat)(cat === k ? '' : k)}><i />{c.label}</button>)}
      </div>
      <p className="meta" role="status">{list.length} event{list.length === 1 ? '' : 's'}</p>
      {months.map(({ m, items }) => <section key={m}><h2 className="month">{m}</h2><ul className="rows">{items.map((e) => <EventRow key={e.key} e={e} featured={featuredKeys.includes(e.key)} />)}</ul></section>)}
      {!list.length && <div className="empty"><h3>Not listed yet</h3><p>We source what isn’t on the calendar. Tell us the event and we’ll look.</p><Link className="btn" href="/request">Request any event</Link></div>}
      {list.length > n && <button type="button" className="btn ghost more" onClick={() => setN(n + PAGE)}>Show more events</button>}
    </div>
  );
}
