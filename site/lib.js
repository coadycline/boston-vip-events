import raw from './data/events.json';

export const PHONE = '+16174678925';
export const PHONE_LABEL = '(617) 467-8925';
export const sms = (body) => `sms:${PHONE}?&body=${encodeURIComponent(body)}`;
export const EMAIL = 'Coadycline@gmail.com';

export const CATS = {
  Celtics: { label: 'Celtics', color: '#2bb673', img: '/img/celtics.webp' },
  Bruins: { label: 'Bruins', color: '#f5b81f', img: '/img/bruins.webp' },
  Patriots: { label: 'Patriots', color: '#4d8dff', img: '/img/patriots.webp' },
  'Red Sox': { label: 'Red Sox', color: '#e5484d', img: '/img/redsox.webp' },
  Concert: { label: 'Concerts', color: '#ffffff', img: '/img/crowd.webp' },
  Nightlife: { label: 'Nightlife', color: '#c9ced6', img: '/img/night-1.webp' },
  Sports: { label: 'More sports', color: '#3fb7c4', img: '/img/hero.webp' },
  Other: { label: 'Shows & more', color: '#a59c8c', img: '/img/hero.webp' },
};

const VENUE_ART = {
  'Big Night Live': '/img/night-1.webp',
  bsmnt: '/img/night-2.webp',
  'The Grand Boston': '/img/night-3.webp',
  Mémoire: '/img/night-4.webp',
};
export const venueArt = (v) => VENUE_ART[v] || '/img/night-1.webp';

// The ticket feed lists add-ons (souvenirs, court passes) and platinum
// duplicates as if they were events. Hide those and collapse repeats of one show.
const ADDON = /\b(fan pass|court pass|replica|souvenir|game ball|platinum tickets)\b/i;
const specificity = (e) => (e.category === 'Other' ? 0 : 1);

export function cleanEvents(list) {
  const slots = new Map();
  for (const e of list) {
    if (ADDON.test(e.name)) continue;
    const timed = e.startsAt && !/tba|tbd/i.test(e.time || '');
    const key = e.category === 'Nightlife' || !timed ? e.key : `${e.venue}|${e.startsAt}`;
    const seen = slots.get(key);
    if (!seen || specificity(e) > specificity(seen)) slots.set(key, e);
  }
  return [...slots.values()].sort((a, b) => a.date.localeCompare(b.date) || a.startsAt.localeCompare(b.startsAt));
}

export const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });

// Swap this for the live app's database query when these components move over.
export function getEvents() {
  const from = today();
  return {
    featured: raw.featured.filter((e) => e.date >= from),
    events: cleanEvents(raw.schedule).filter((e) => e.date >= from),
  };
}

export function dateParts(iso) {
  const d = new Date(`${iso}T12:00:00Z`);
  const f = (o) => d.toLocaleDateString('en-US', { timeZone: 'UTC', ...o });
  return { day: f({ day: 'numeric' }), mon: f({ month: 'short' }), wd: f({ weekday: 'short' }), weekday: f({ weekday: 'long' }), monthYear: f({ month: 'long', year: 'numeric' }), full: f({ weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) };
}
export const nightName = (e) => e.name.replace(new RegExp(` at ${e.venue}$`), '');
export const requestHref = (e) => `/request?event=${encodeURIComponent(e.key)}${e.category === 'Nightlife' ? '&table=1' : ''}`;
