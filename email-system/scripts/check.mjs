// Quality gate for every generated template. Run: npm run check  (add --links to also request every web address)
import { readFileSync, readdirSync } from 'node:fs';
import { CAMPAIGNS } from '../src/campaigns.mjs';
import { PLATFORMS, ADDRESS_BLANK } from '../src/brand.mjs';
import { review } from '../src/engine.mjs';
import { settings } from '../settings.mjs';
const root = new URL('../', import.meta.url), read = (p) => readFileSync(new URL(p, root), 'utf8');
const fails = [], notes = [], urls = new Set(), need = (ok, m) => { if (!ok) fails.push(m); };

for (const platform of Object.keys(PLATFORMS)) for (const f of readdirSync(new URL(`templates/${platform}/`, root))) {
  const h = read(`templates/${platform}/${f}`), at = `${platform}/${f}`, p = PLATFORMS[platform], txt = read(`text/${platform}/${f.replace('.html', '.txt')}`);
  need(Buffer.byteLength(h) < 100000, `${at}: over 100 KB, Gmail will clip it`);
  need(!/<script|<link|<form|<iframe|javascript:|@import|\bon(click|load)=/i.test(h), `${at}: has something email apps don’t support`);
  need(!/(src|href)="(?!https:\/\/|tel:|mailto:|\{|\*\|)/.test(h), `${at}: has a link or image that isn’t absolute HTTPS`);
  need([...h.matchAll(/<img [^>]*>/g)].every(([i]) => /alt="/.test(i) && /width="\d/.test(i)), `${at}: an image has no alt text or width`);
  need(h.includes(`href="${p.unsubscribe}"`) && txt.includes(p.unsubscribe), `${at}: unsubscribe link missing`);
  need(!p.preferences || h.includes(`href="${p.preferences}"`), `${at}: preferences link missing`);
  need((h.match(/<table/g) || []).length === (h.match(/<\/table>/g) || []).length && (h.match(/<td/g) || []).length === (h.match(/<\/td>/g) || []).length && (h.match(/<tr/g) || []).length === (h.match(/<\/tr>/g) || []).length, `${at}: unbalanced table tags`);
  need(!/undefined|NaN|\[object|\{first\}/.test(h + txt), `${at}: leftover code in the output`);
  need(/max-width:640px/.test(h) && /v:roundrect/.test(h) || f.includes('personal'), `${at}: missing width or Outlook button`);
  if (h.includes(ADDRESS_BLANK)) notes.push(platform);
  for (const m of h.matchAll(/(?:src|href)="(https:\/\/[^"]+)"/g)) urls.add(m[1].replace(/&amp;/g, '&'));
}
// Every dated event must match the calendar snapshot, date, time and venue.
const cal = JSON.parse(read('src/events.json')), norm = (s) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
let dated = 0;
for (const c of CAMPAIGNS) {
  const list = c.sections.flatMap((s) => [s, ...(s.items || [])]).filter((e) => e.date);
  for (const e of list) {
    dated++;
    const day = cal.filter((x) => x.date === e.date && x.venue === e.venue), key = norm(e.name.replace(/^Boston |^New England /, '').split(/ vs\.| Live/)[0]).slice(0, 8);
    const hit = day.find((x) => norm(x.name).includes(key.replace(/^redsoxho.*/, 'redsox')));
    need(hit, `${c.name}: “${e.name}” on ${e.date} isn’t on the calendar`);
    if (hit) need(hit.time === e.time || (/TB[AD]/i.test(hit.time) && /TB[AD]/i.test(e.time)), `${c.name}: “${e.name}” is ${hit.time} on the calendar, ${e.time} in the email`);
  }
  for (const p of c.pairs) need(p.subject.length <= 60 && p.preheader.length <= 110, `${c.name}: “${p.subject}” is too long`);
  need(c.pairs.length === 5, `${c.name}: needs five subject lines`);
  for (const x of review(c, { ...settings, platform: 'mailchimp' })) (x.level === 'stop' ? fails : notes).push(`${c.name}: ${x.text}`);
}
if (process.argv.includes('--links')) {
  const pages = [...new Set([...urls].map((u) => u.split('#')[0]))].filter((u) => !/instagram\.com/.test(u));
  await Promise.all(pages.map(async (u) => { try { const r = await fetch(u, { redirect: 'follow' }); need(r.ok, `${u} answered ${r.status}`); await r.arrayBuffer(); } catch (e) { fails.push(`${u}: ${e.cause?.code || e.message}`); } }));
  console.log(`Requested ${pages.length} web addresses. Instagram links aren’t requested because Instagram blocks automated checks.`);
}
console.log(`${dated} dated events compared with the calendar.`);
for (const n of new Set(notes)) console.log(/^\w+$/.test(n) ? `Note: ${n} templates need your mailing address (settings.mjs or the builder).` : `Note: ${n}`);
if (fails.length) { console.error(`\n${fails.length} problem(s):\n${fails.join('\n')}`); process.exit(1); }
console.log('All checks passed.');
