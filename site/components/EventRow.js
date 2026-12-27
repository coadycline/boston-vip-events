import Link from 'next/link';
import { CATS, dateParts, requestHref } from '../lib';

export default function EventRow({ e, featured }) {
  const d = dateParts(e.date); const c = CATS[e.category] || CATS.Other;
  return (
    <li className="row" style={{ '--c': c.color }}>
      <span className="row-date"><b>{d.day}</b><small>{d.wd}</small></span>
      <span className="row-main"><i className="tag">{c.label}{featured && ' · Featured'}</i><b>{e.name}</b><small>{e.time} · {e.venue}</small></span>
      <Link className="btn sm ghost" href={requestHref(e)} aria-label={`Request ${e.name}, ${d.mon} ${d.day}`}>{e.category === 'Nightlife' ? 'Book table' : 'Request'}</Link>
    </li>
  );
}
