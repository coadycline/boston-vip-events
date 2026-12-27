import Head from '../../components/Head';
import NightCard from '../../components/NightCard';
import { getEvents } from '../../lib';

export const revalidate = 3600;
export const metadata = { title: 'Boston Nightlife & VIP Tables' };
export default function Page() {
  const nights = getEvents().events.filter((e) => e.category === 'Nightlife');
  return <section className="wrap page"><Head as="h1" kicker="VIP Nightlife" title="Boston nights, on the list">Tables and VIP access at Big Night Live, The Grand, Mémoire, bsmnt and more. Request a VIP table and your host handles the rest.</Head><div className="nights">{nights.map((e) => <NightCard key={e.key} e={e} />)}</div><p className="mid"><a className="btn ghost" href="https://spkeasy.com/ms/TheVipHost" target="_blank" rel="noopener">See every night on TheVipHost</a></p></section>;
}
