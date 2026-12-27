import Head from '../../components/Head';
import Calendar from '../../components/Calendar';
import { getEvents } from '../../lib';

export const metadata = { title: 'Boston Event Calendar — Celtics, Bruins, Patriots, Red Sox & Concerts' };
export default async function Page({ searchParams }) {
  const { cat } = await searchParams; const { events, featured } = getEvents();
  return <section className="wrap page"><Head as="h1" kicker="Event calendar" title="Every big night in Boston.">Search games, concerts and nights out, then request any of them. Not listed? Your concierge sources it.</Head><Calendar key={cat || ''} events={events} featuredKeys={featured.map((e) => e.key)} initialCat={cat || ''} /></section>;
}
