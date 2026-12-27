'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { dateParts, nightName, requestHref, venueArt } from '../lib';

export default function NightCard({ e }) {
  const fallback = venueArt(e.venue);
  const [src, setSrc] = useState(e.image || fallback);
  const img = useRef(null);
  // The flyer can fail before React attaches onError, so check once on mount too.
  useEffect(() => { if (img.current?.complete && !img.current.naturalWidth) setSrc(fallback); }, [fallback]);
  const d = dateParts(e.date);
  return (
    <article className="night">
      <div className="night-img"><img ref={img} src={src} alt="" loading="lazy" onError={() => setSrc(fallback)} /></div>
      <div className="night-body">
        <p className="meta">{d.wd}, {d.mon} {d.day} · {e.time}</p>
        <h3>{nightName(e)}</h3>
        <p className="meta">{e.venue}</p>
        <div className="night-act">
          <Link className="btn sm" href={requestHref(e)}>Book tables</Link>
          {e.link && <a className="btn sm ghost" href={e.link} target="_blank" rel="noopener">Buy tickets</a>}
        </div>
      </div>
    </article>
  );
}
