import Link from 'next/link';

export default function Ticket({ tone = '', tag, title, listTitle, items, cta, href, left, right, note }) {
  return (
    <article className={`ticket ${tone}`}>
      <div className="t-top"><p>{tag}</p><h3>{title}</h3></div>
      <div className="t-mid">
        <b>{listTitle}</b>
        <ul>{items.map((i) => <li key={i}>{i}</li>)}</ul>
        {note && <p className="note">{note}</p>}
        <Link className="btn" href={href}>{cta}</Link>
      </div>
      <div className="t-end"><div className="bars" aria-hidden="true" /><p><span>{left}</span><span>{right}</span></p></div>
    </article>
  );
}
