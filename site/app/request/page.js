import Head from '../../components/Head';
import RequestForm from '../../components/RequestForm';
import { getEvents, sms } from '../../lib';

export const metadata = { title: 'Request VIP Access' };
const one = (v) => (Array.isArray(v) ? v[0] : v) || '';
export default async function Page({ searchParams }) {
  const p = await searchParams; const { events } = getEvents();
  return (
    <section className="wrap page req">
      <div><Head as="h1" kicker="Request VIP access" title="Tell us the occasion.">Share the event, your guests and the experience you have in mind. Your specialist comes back personally with options and one all-in total. A request is free, and nothing is charged until you approve.</Head>
        <ul className="ticks"><li>20+ years in Boston hospitality</li><li>One dedicated specialist</li><li>No payment until you approve a proposal</li></ul>
        <a className="btn ghost" href={sms('Hi Coady, I’m planning an event.')}>Text Coady instead</a></div>
      <RequestForm key={JSON.stringify(p)} events={events} initialKey={one(p.event)} table={one(p.table) === '1'} occasion={one(p.occasion).slice(0, 60)} />
    </section>
  );
}
