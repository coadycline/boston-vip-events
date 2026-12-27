import Link from 'next/link';

export default function Nav() {
  return (
    <nav className="nav" aria-label="Main">
      <Link href="/" className="nav-mark" aria-label="Seats To Suites home">S</Link>
      <Link href="/#experiences" className="wide">Experiences</Link>
      <Link href="/events">Events</Link>
      <Link href="/nightlife">Nightlife</Link>
      <Link href="/#concierge" className="wide">Concierge</Link>
      <Link href="/#insider" className="wide">Insider List</Link>
      <Link href="/request" className="nav-cta">Request<span className="wide-i"> VIP Access</span></Link>
    </nav>
  );
}
