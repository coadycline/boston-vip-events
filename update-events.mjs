// Adds newly announced TD Garden, Fenway Park and Gillette Stadium events to events.json.
// Existing events (and their ids, which saved inquiries point at) are never removed or renumbered.
// Run: npm ci && npx playwright install --with-deps chromium && npm run update
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const FILE = new URL('../events.json', import.meta.url);
const TODAY = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
const MONTHS = { JAN: '01', FEB: '02', MAR: '03', APR: '04', MAY: '05', JUN: '06', JUL: '07', AUG: '08', SEP: '09', OCT: '10', NOV: '11', DEC: '12' };
const CODES = { 'TD Garden': 'td', 'Gillette Stadium': 'gs', 'Fenway Park': 'fp' };

// ---------- classify / compare ----------
function typeOf(name, category = '') {
  const s = `${name} ${category}`;
  if (/Celtics/i.test(name)) return 'Celtics';
  if (/Bruins/i.test(name)) return 'Bruins';
  if (/Red Sox/i.test(name)) return 'Red Sox';
  if (/Patriots/i.test(name)) return 'Patriots';
  if (/Revolution|Legacy FC/i.test(name)) return 'Soccer';
  if (/college|ncaa|navy|notre dame|bowl|harvard|yale|friars|duke|umass|boston college|uconn|football/i.test(s)) return 'College';
  if (/pop|rock|rap|hip hop|techno|electronic|classical|alternative|metal|concert|festival|country|r&b|jazz|latin|tour|live '?\d\d/i.test(s)) return 'Concert';
  return 'Other';
}
const norm = (s) => String(s).toLowerCase()
  .replace(/cancelled\s*[–-]\s*/g, '')
  .replace(/\b(nba preseason|nba cup|tbd|boston|the|vs|at|and)\b/g, ' ')
  .replace(/\(.*?\)/g, ' ')
  .replace(/[^a-z0-9]+/g, '');
const sameName = (a, b) => { const x = norm(a), y = norm(b); return x === y || (x.length > 5 && y.length > 5 && (x.includes(y) || y.includes(x))); };
const isTbd = (t) => !t || /tba|tbd|all day/i.test(t);
const days = (a, b) => Math.abs((new Date(a) - new Date(b)) / 864e5);
const titleCase = (s) => s.toLowerCase().replace(/\b([a-z])/g, (m) => m.toUpperCase()).replace(/\bVs\b/g, 'vs').replace(/\bFc\b/g, 'FC').replace(/\bNcaa\b/g, 'NCAA').replace(/\bSmx\b/g, 'SMX').replace(/\bIi\b/g, 'II').replace(/\bIii\b/g, 'III').replace(/\bCf\b/g, 'CF');

// ---------- scrapers ----------
async function scrapeGuide(page, slug, venue) {
  await page.goto(`https://bostonevents.guide/venue/${slug}/`, { waitUntil: 'networkidle', timeout: 90_000 });
  const countLinks = () => page.evaluate(() => new Set([...document.querySelectorAll('a[href^="/tickets/"]')].map((a) => a.getAttribute('href')).filter((h) => /-20\d\d-/.test(h))).size);
  let prev = -1;
  for (let i = 0; i < 25; i++) {
    const n = await countLinks();
    if (n === prev) break;
    prev = n;
    const clicked = await page.evaluate(() => {
      const b = [...document.querySelectorAll('div,span,button')].find((e) => e.textContent.trim() === 'Load More Events' && e.children.length === 0);
      if (b) b.click();
      return !!b;
    });
    if (!clicked) break;
    await page.waitForTimeout(2500);
  }
  return page.evaluate(({ MONTHS, venue }) => {
    const seen = new Set(); const rows = [];
    for (const a of document.querySelectorAll('a[href^="/tickets/"]')) {
      const h = a.getAttribute('href');
      if (!/-20\d\d-/.test(h) || seen.has(h)) continue;
      let p = a, L = null;
      for (let i = 0; i < 8 && p.parentElement; i++) {
        p = p.parentElement;
        const lines = p.innerText.split('\n').map((s) => s.trim()).filter(Boolean);
        if (MONTHS[lines[0]] && /^\d{1,2}$/.test(lines[1])) { L = lines; break; }
      }
      if (!L) continue;
      seen.add(h);
      const vi = L.findIndex((s) => s.includes('•'));
      if (vi < 1 || !L[vi].startsWith(venue)) continue;
      const num = (re) => { const s = L.find((x) => re.test(x)); return s ? Number(s.replace(/[^0-9]/g, '')) || null : null; };
      rows.push({
        date: `${L[2]}-${MONTHS[L[0]]}-${L[1].padStart(2, '0')}`, time: L[3], venue, event: L[vi - 1], category: L[5] || '',
        from_price: num(/^From \$/), avg_price: num(/Avg\. price/),
      });
    }
    return rows;
  }, { MONTHS, venue });
}

async function scrapeGillette(page) {
  await page.goto('https://www.gillettestadium.com/upcoming-events/', { waitUntil: 'networkidle', timeout: 90_000 });
  for (let i = 0; i < 10; i++) {
    const clicked = await page.evaluate(() => {
      const b = [...document.querySelectorAll('a,button,div,span')].find((e) => /^load more/i.test(e.textContent.trim()) && e.children.length === 0 && e.offsetParent);
      if (b) b.click();
      return !!b;
    });
    if (!clicked) break;
    await page.waitForTimeout(2500);
  }
  const lines = (await page.evaluate(() => document.body.innerText)).split('\n').map((s) => s.trim()).filter((s) => s && s !== ',' && s !== '|');
  const rows = [];
  const MON = { Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06', Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12' };
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^([A-Z][a-z]{2}) (\d{1,2}), (\d{4})$/);
    if (!m || !MON[m[1]]) continue;
    let j = i - 1;
    while (j >= 0 && /^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)$/.test(lines[j])) j--;
    if (j < 0) continue;
    let name = lines[j].replace(/\s*[–-]\s*BUY TICKETS NOW/i, '').replace(/\s*\(TIME TBA\)/i, '').trim();
    const tbd = /^TBD:\s*/i.test(name);
    name = titleCase(name.replace(/^TBD:\s*/i, ''));
    const next = lines[i + 1] || '';
    const time = /^\d{1,2}:\d{2}\s?[AP]M$/i.test(next) ? next.toUpperCase() : (/^all day$/i.test(next) || tbd ? 'Time TBD' : 'Time TBA');
    rows.push({ date: `${m[3]}-${MON[m[1]]}-${m[2].padStart(2, '0')}`, time, venue: 'Gillette Stadium', event: name + (tbd ? ' (date/time TBD)' : ''), category: '', from_price: null, avg_price: null });
  }
  return rows;
}

// ---------- merge ----------
function merge(existing, found) {
  const ids = new Set(existing.map((r) => r.id));
  const added = [], changed = [];
  for (const f of found) {
    if (!f.date || f.date < TODAY || !f.event) continue;
    const sameVenue = existing.filter((r) => r.venue === f.venue);
    if (sameVenue.some((r) => r.date === f.date && sameName(r.event, f.event))) {
      // Fill in a time that was TBA/TBD before.
      const r = sameVenue.find((x) => x.date === f.date && sameName(x.event, f.event));
      if (isTbd(r.time) && !isTbd(f.time)) { r.time = f.time; r.event = r.event.replace(/\s*\(date\/time TBD\)/i, ''); changed.push(r); }
      continue;
    }
    // A TBD-dated event that has now been given a nearby date: move it, keep its id.
    const moved = sameVenue.find((r) => isTbd(r.time) && sameName(r.event, f.event) && days(r.date, f.date) <= 7 && r.date >= TODAY);
    if (moved) {
      moved.date = f.date;
      if (!isTbd(f.time)) { moved.time = f.time; moved.event = moved.event.replace(/\s*\(date\/time TBD\)/i, ''); }
      changed.push(moved);
      continue;
    }
    let id = `${CODES[f.venue]}-${f.date}`;
    for (let n = 2; ids.has(id); n++) id = `${CODES[f.venue]}-${f.date}-${n}`;
    ids.add(id);
    const row = { id, date: f.date, time: f.time, venue: f.venue, event: f.event, type: typeOf(f.event, f.category), from_price: f.from_price, avg_price: f.avg_price, added: TODAY };
    existing.push(row);
    added.push(row);
  }
  existing.sort((a, b) => (a.date + a.venue + a.time).localeCompare(b.date + b.venue + b.time));
  return { added, changed };
}

// ---------- main ----------
const existing = JSON.parse(await readFile(FILE, 'utf8'));
const browser = await chromium.launch();
const page = await browser.newPage({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36' });
const found = [];
for (const [label, run] of [
  ['TD Garden', () => scrapeGuide(page, 'td-garden', 'TD Garden')],
  ['Fenway Park', () => scrapeGuide(page, 'fenway-park', 'Fenway Park')],
  ['Gillette Stadium', () => scrapeGillette(page)],
]) {
  try {
    const rows = await run();
    console.log(`${label}: ${rows.length} events found`);
    found.push(...rows);
  } catch (e) {
    console.warn(`${label}: couldn't load (${e.message}) — skipped this run`);
  }
}
await browser.close();

const { added, changed } = merge(existing, found);
if (added.length || changed.length) {
  await writeFile(FILE, JSON.stringify(existing, null, 0).replace(/\},\{/g, '},\n{') + '\n');
  for (const r of added) console.log(`+ ${r.date} · ${r.venue} · ${r.event}`);
  for (const r of changed) console.log(`~ ${r.date} ${r.time} · ${r.venue} · ${r.event}`);
} else {
  console.log('No new Boston venue events today.');
}
