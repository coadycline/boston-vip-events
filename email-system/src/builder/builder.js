{
const $ = (id) => document.getElementById(id), clone = (o) => JSON.parse(JSON.stringify(o));
const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) k === 'aria' ? Object.entries(v).forEach(([a, b]) => n.setAttribute('aria-' + a, b)) : (n[k] = v); n.append(...kids.filter((x) => x != null)); return n; };
const KEY = 's2s-email-builder-v1', today = () => new Date().toLocaleDateString('en-CA');
let store = { drafts: {}, mine: {}, current: 'weekly', opt: { platform: 'mailchimp', address: SETTINGS.address || '', imageHost: SETTINGS.imageHost || '' } };
try { store = { ...store, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
if (!store.opt.imageHost) store.opt.imageHost = SETTINGS.imageHost || ''; // drafts saved before photo hosting was set up
const original = (id) => CAMPAIGNS.find((c) => c.id === id);
const load = (id) => clone(store.mine[id] || store.drafts[id] || original(id) || CAMPAIGNS[0]);
let doc = load(store.current), open = new Set([0]), width = 390, target = null, shape = 'wide', downloads = null;
const history = [];
if (window.claude && window.claude.use) window.claude.use('downloads').then((d) => { downloads = d; }).catch(() => {});

let toastT; const toast = (t) => { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 2600); };
const ask = (text, yes, fn) => { $('ask').querySelector('p').textContent = text; $('yes').textContent = yes; $('yes').onclick = () => { $('ask').close(); fn(); }; $('no').onclick = () => $('ask').close(); $('ask').showModal(); };

// ── Saving and undo ──
let saveT, last = JSON.stringify(doc);
function save() {
  const id = store.current; (store.mine[id] ? store.mine : store.drafts)[id] = doc;
  try { localStorage.setItem(KEY, JSON.stringify(store)); $('saved').textContent = 'Saved'; } catch { $('saved').textContent = 'Not saved: storage is full'; }
}
function changed(redraw) {
  clearTimeout(saveT); $('saved').textContent = 'Saving…';
  const commit = () => { const now = JSON.stringify(doc); if (now !== last) { history.push(last); if (history.length > 50) history.shift(); last = now; $('undo').disabled = false; } save(); paint(); };
  if (redraw) { commit(); drawSections(); } else saveT = setTimeout(commit, 300);
}
$('undo').onclick = () => { clearTimeout(saveT); if (JSON.stringify(doc) !== last) doc = JSON.parse(last); else if (history.length) { last = history.pop(); doc = JSON.parse(last); } $('undo').disabled = !history.length; save(); drawAll(); };
function switchTo(id) { clearTimeout(saveT); save(); store.current = id; doc = load(id); last = JSON.stringify(doc); history.length = 0; $('undo').disabled = true; open = new Set([0]); save(); drawAll(); }

// ── Fields ──
function field(obj, f) {
  const set = (v, redraw) => { obj[f.k] = v; changed(redraw); };
  if (f.kind === 'check') { const i = el('input', { type: 'checkbox', checked: !!obj[f.k] }); i.onchange = () => set(i.checked); return el('label', { className: 'check' }, i, f.label); }
  if (f.kind === 'image') return imageField(obj, f);
  let i;
  if (f.kind === 'area') i = el('textarea', { rows: f.k === 'options' || f.k === 'perks' ? 4 : 5, value: obj[f.k] || '' });
  else if (f.kind === 'select') { i = el('select'); f.options.forEach(([v, l]) => i.append(el('option', { value: v, textContent: l }))); i.value = obj[f.k]; }
  else i = el('input', { type: f.kind === 'date' ? 'date' : 'text', value: obj[f.k] || '', autocomplete: 'off' });
  if (f.k === 'cta') i.setAttribute('list', 'ctas');
  if (f.kind === 'url') i.inputMode = 'url';
  i.oninput = () => set(i.value);
  const wrap = el('label', {}, f.label); wrap.append(i);
  if (f.kind !== 'url') return wrap;
  const pick = el('select', { ariaLabel: `${f.label}: choose a page` }, el('option', { value: '', textContent: 'Choose a page on your site…' }));
  LINKS.forEach(([l, u]) => pick.append(el('option', { value: u, textContent: l })));
  pick.value = LINKS.some(([, u]) => u === obj[f.k]) ? obj[f.k] : '';
  pick.onchange = () => { if (pick.value) { i.value = pick.value; set(pick.value); } };
  pick.style.marginTop = '6px';
  return el('div', {}, wrap, pick);
}
function imageField(obj, f) {
  const cur = obj[f.k], own = cur && typeof cur === 'object' ? cur : null, box = el('div', {}, el('label', { textContent: f.label })), strip = el('div', { className: 'thumbs' });
  const pick = (v) => { obj[f.k] = v; changed(true); };
  strip.append(el('button', { type: 'button', textContent: 'No photo', onclick: () => pick(''), aria: { pressed: !cur } }));
  if (own && (own.local || own.src)) strip.append(el('button', { type: 'button', aria: { pressed: true, label: 'Your photo' } }, el('img', { src: own.local || own.src, alt: '' })));
  for (const [k, v] of Object.entries(IMAGES)) strip.append(el('button', { type: 'button', title: v.label, onclick: () => pick(k), aria: { pressed: cur === k, label: v.label } }, el('img', { src: THUMBS[k], alt: '', loading: 'lazy' })));
  box.append(strip);
  const file = el('input', { type: 'file', accept: 'image/*' });
  file.onchange = () => file.files[0] && shrink(file.files[0], shape).then((r) => pick({ src: '', alt: own ? own.alt : '', ...r }), () => toast('That file couldn’t be opened as a photo.'));
  const sh = el('select', { ariaLabel: 'Shape for uploaded photos' }, el('option', { value: 'wide', textContent: 'Crop wide' }), el('option', { value: 'full', textContent: 'Keep shape' })); sh.value = shape; sh.onchange = () => { shape = sh.value; };
  box.append(el('div', { className: 'two' }, el('label', { className: 'filebtn', style: 'margin:0' }, 'Upload photo', file), sh));
  if (!own) { box.append(el('button', { type: 'button', textContent: 'Use a photo link instead', style: 'margin-top:8px', onclick: () => pick({ src: 'https://', alt: '', w: 1200, h: 600 }) })); return box; }
  const o = el('div', { className: 'own' });
  if (own.local) o.append(el('p', { className: 'hint', textContent: 'Email apps can’t show a photo from your device. Download this resized copy, upload it to your email platform’s file library, then paste its link below.' }), el('button', { type: 'button', textContent: 'Download resized photo', onclick: async () => give(`${slugify(obj.name || obj.title || 'photo')}.jpg`, await (await fetchData(own.local))) }));
  const src = el('input', { value: own.src, inputMode: 'url', placeholder: 'https://' }), alt = el('input', { value: own.alt, placeholder: 'Fans watching from a private suite' });
  src.oninput = () => { own.src = src.value.trim(); changed(); const t = new Image(); t.onload = () => { if (own.src === t.src) { own.w = t.naturalWidth; own.h = t.naturalHeight; changed(); } }; if (/^https:\/\/.+\..+/.test(own.src)) t.src = own.src; };
  alt.oninput = () => { own.alt = alt.value; changed(); };
  o.append(el('label', {}, 'Photo link', src), el('label', {}, 'Describe the photo', alt)); box.append(o); return box;
}
const fetchData = async (uri) => { const [h, b] = uri.split(','), s = atob(b); return new Blob([Uint8Array.from(s, (c) => c.charCodeAt(0))], { type: h.slice(5).split(';')[0] }); };
async function shrink(file, mode) {
  const url = URL.createObjectURL(file), im = new Image(); im.src = url; await im.decode();
  let sw = im.naturalWidth, sh = im.naturalHeight, sx = 0, sy = 0;
  if (mode === 'wide') { if (sw / sh > 2) { sx = (sw - sh * 2) / 2; sw = sh * 2; } else { sy = (sh - sw / 2) / 2; sh = sw / 2; } }
  const w = Math.min(1200, Math.round(sw)), h = Math.round(w * sh / sw), c = el('canvas', { width: w, height: h }), x = c.getContext('2d');
  x.fillStyle = '#050403'; x.fillRect(0, 0, w, h); x.drawImage(im, sx, sy, sw, sh, 0, 0, w, h); URL.revokeObjectURL(url);
  let q = 0.84, d = c.toDataURL('image/jpeg', q); while (d.length > 270000 && q > 0.45) d = c.toDataURL('image/jpeg', q -= 0.08);
  return { local: d, w, h };
}

// ── Section list ──
const move = (a, i, by) => { const [x] = a.splice(i, 1); a.splice(i + by, 0, x); };
function card(list, i, title, sub, isOpen, toggle, body, cls = '', what = 'section') {
  const n = title || 'Untitled', b = (t, label, off, fn) => el('button', { type: 'button', className: 'mv', textContent: t, disabled: off, onclick: fn, aria: { label } });
  return el('div', { className: 'sec ' + cls }, el('div', { className: 'head' },
    el('button', { type: 'button', className: 'open', onclick: toggle, aria: { expanded: isOpen } }, el('b', { textContent: n }), el('span', { textContent: sub || ' ' })),
    b('↑', `Move ${n} up`, !i, () => { if (what === 'section') open = new Set(); move(list, i, -1); changed(true); }), b('↓', `Move ${n} down`, i === list.length - 1, () => { if (what === 'section') open = new Set(); move(list, i, 1); changed(true); })),
  isOpen ? el('div', { className: 'body' }, ...body(), el('div', { className: 'rowbtns' }, el('button', { type: 'button', textContent: 'Duplicate', onclick: () => { list.splice(i + 1, 0, clone(list[i])); changed(true); } }), el('button', { type: 'button', className: 'del', textContent: `Remove ${what}`, onclick: () => { list.splice(i, 1); open = new Set(); changed(true); toast('Removed. Tap Undo to bring it back.'); } }))) : null);
}
const openItems = new WeakSet();
function drawSections() {
  const y = $('edit').scrollTop, act = document.activeElement && document.activeElement.getAttribute('aria-label');
  $('sections').replaceChildren(...doc.sections.map((s, i) => { const T = SECTIONS[s.type]; return card(doc.sections, i, T.label, s.title || s.name || (s.body || '').split('\n')[0], open.has(i), () => { open.has(i) ? open.delete(i) : open.add(i); drawSections(); }, () => {
    const out = T.fields.map((f) => field(s, f));
    if (T.item) {
      const items = s.items = s.items || [], noun = s.type === 'events' ? 'event' : s.type === 'steps' ? 'step' : 'service';
      const add = (x) => { items.push(x); openItems.add(x); changed(true); };
      out.push(el('div', {}, el('h2', { textContent: `${noun[0].toUpperCase()}${noun.slice(1)}s`, style: 'margin:20px 0 4px' }), ...items.map((x, j) => card(items, j, x.name, [whenText(x, true), x.venue].filter(Boolean).join(' · ') || x.note, openItems.has(x), () => { openItems.has(x) ? openItems.delete(x) : openItems.add(x); drawSections(); }, () => T.item.map((f) => field(x, f)), 'item', noun)),
        el('div', { className: 'rowbtns' }, noun === 'event' ? el('button', { type: 'button', className: 'gold', textContent: 'Add from the calendar', onclick: () => { target = items; $('q').value = ''; hits(); $('picker').showModal(); } }) : null,
          el('button', { type: 'button', textContent: `Add a blank ${noun}`, onclick: () => add(noun === 'event' ? { name: 'Event name', date: '', time: '', when: '', venue: '', note: '', image: 'arena', cta: 'Request access', url: 'https://seatstosuites.com/request' } : { name: `New ${noun}`, note: '', cta: '', url: '' }) }))));
    }
    return out;
  }); }));
  $('edit').scrollTop = y;
  if (act) { const f = [...$('sections').querySelectorAll('[aria-label]')].find((n) => n.getAttribute('aria-label') === act); if (f && !f.disabled) f.focus({ preventScroll: true }); }
}

// ── Calendar ──
const PHOTO = { Celtics: 'celtics', Bruins: 'bruins', Patriots: 'patriots', 'Red Sox': 'redsox', Concert: 'show', Nightlife: 'concert' };
function hits() {
  const q = $('q').value.toLowerCase().trim(), all = CALENDAR.filter((e) => e.date >= today() && (!q || `${e.name} ${e.venue} ${e.category}`.toLowerCase().includes(q))).slice(0, 60);
  $('hits').replaceChildren(...(all.length ? all.map((e) => el('li', {}, el('button', { type: 'button', onclick: () => {
    const name = e.name.replace(/\s*\(date\/time TBD\)/i, '').replace(e.category === 'Nightlife' ? ` at ${e.venue}` : '\u0000', ''), tbd = /date\/time TBD/i.test(e.name);
    const x = { name, date: tbd ? '' : e.date, time: tbd ? '' : e.time, when: tbd ? 'Date and time TBD' : '', venue: e.venue, note: '', image: PHOTO[e.category] || 'arena', cta: e.category === 'Nightlife' ? 'Request a table' : 'Request access', url: e.category === 'Nightlife' ? 'https://seatstosuites.com/nightlife' : PHOTO[e.category] ? `https://seatstosuites.com/events?cat=${encodeURIComponent(e.category)}` : 'https://seatstosuites.com/events' };
    target.push(x); changed(true); toast(`Added ${name}`);
  } }, e.name, el('span', { textContent: `${whenText(e, true)} · ${e.venue}` })))) : [el('li', { className: 'hint', textContent: 'No upcoming events match. You can add a blank event and type the details.' })]));
}
$('q').oninput = hits;

// ── Preview ──
const HINT = { light: 'The design is black in light mode too, like your website.', dark: 'Apple Mail and Outlook keep the black design as is.', invert: 'An approximation. Gmail on iPhone can flip dark emails to light, and no email can turn that off. Everything stays readable.', off: 'Many inboxes hide photos until the reader allows them. The words and buttons still work.' };
const opts = () => ({ ...store.opt });
function fit() {
  const w = $('stage').clientWidth; if (!w) return; const z = Math.min(1, w / width), p = $('phone');
  p.style.width = width + 'px'; p.style.transform = `scale(${z})`; p.style.marginInlineStart = z === 1 ? `${(w - width) / 2}px` : 0; $('stage').style.height = p.offsetHeight * z + 'px';
}
function size() { const pane = $('preview'), y = pane.scrollTop, d = $('frame').contentDocument; if (d && d.body) { $('frame').style.height = 0; $('frame').style.height = d.documentElement.scrollHeight + 'px'; } fit(); pane.scrollTop = y; }
function paint() {
  const mode = $('mode').value, r = render(doc, { ...opts(), preview: true, localImages: THUMBS }), sample = (s) => s.split(PLATFORMS[store.opt.platform].first).join('Alex').split(PLATFORMS[store.opt.platform].subjectFirst).join('Alex');
  let h = sample(r.html);
  if (mode === 'invert') h = h.replace('</head>', '<style>html{background:#fff}body{filter:invert(1) hue-rotate(180deg)}img{filter:invert(1) hue-rotate(180deg)}</style></head>');
  if (mode === 'off') h = h.replace(/(<img src=")[^"]*"/g, '$1"');
  $('frame').onload = () => { const d = $('frame').contentDocument; d.addEventListener('click', (e) => { if (e.target.closest('a')) e.preventDefault(); }); size(); if (d.fonts) d.fonts.ready.then(size); };
  $('frame').srcdoc = h;
  $('phone').className = mode === 'dark' || mode === 'invert' ? 'night' : ''; $('modehint').textContent = HINT[mode];
  const [a, b, c] = $('inbox').children; a.textContent = 'Seats To Suites'; b.textContent = sample(r.subject) || 'No subject line yet'; c.textContent = sample(r.preheader);
  $('slen').textContent = `${(doc.subject || '').length} of 60`; $('plen').textContent = `${(doc.preheader || '').length} of 110`;
  // checks
  const list = review(doc, opts(), today()), stops = list.filter((x) => x.level === 'stop').length;
  $('checks').replaceChildren(...(list.length ? list : [{ level: 'ok', text: 'Everything checks out. Send yourself a test first.' }]).map((x) => el('li', { className: x.level, textContent: x.text })));
  $('draftwrap').hidden = !stops; $('draftwrap').style.display = stops ? '' : 'none'; const block = stops > 0 && !$('draft').checked;
  for (const i of ['copyhtml', 'dlhtml', 'copytext', 'dltext']) $(i).disabled = block;
  $('plain').value = render(doc, opts()).text;
  const p = PLATFORMS[store.opt.platform]; $('addrhint').textContent = p.address ? `Leave this empty and ${store.opt.platform === 'generic' ? 'a {{mailing_address}} tag marks the spot' : `${p.label} fills in the address from your account`}.` : `${p.label} has no address tag, so type it here. It appears in the footer.`;
}

// ── Export ──
async function copy(t, what) { try { await navigator.clipboard.writeText(t); } catch { const a = el('textarea', { value: t }); document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); if (!ok) return toast('Copying was blocked. Try the download instead.'); } toast(`${what} copied`); }
async function give(name, data) {
  const blob = data instanceof Blob ? data : new Blob([data], { type: name.endsWith('.html') ? 'text/html' : name.endsWith('.json') ? 'application/json' : 'text/plain' });
  if (downloads) { try { await downloads.save({ filename: name, data: blob }); } catch { toast('The download didn’t go through.'); } return; }
  if (window.claude) return toast('Downloads aren’t available here. Use Copy instead.');
  const a = el('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Downloaded');
}
const out = () => render(doc, opts()), fname = () => `${slugify(doc.name)}-${store.opt.platform}`;
$('copyhtml').onclick = () => copy(out().html, 'HTML'); $('dlhtml').onclick = () => give(fname() + '.html', out().html);
$('copytext').onclick = () => copy(out().text, 'Plain text'); $('dltext').onclick = () => give(fname() + '.txt', out().text);
$('copysubject').onclick = () => copy(out().subject, 'Subject line'); $('copypre').onclick = () => copy(out().preheader, 'Preview text');
$('dlproject').onclick = () => { save(); give(`seatstosuites-emails-${today()}.json`, JSON.stringify(store)); };
$('openproject').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const s = JSON.parse(await f.text()), good = (m) => m && typeof m === 'object' && Object.values(m).every((c) => c && Array.isArray(c.sections) && c.sections.every((x) => SECTIONS[x.type]));
    if (!good(s.drafts) || !good(s.mine)) throw 0;
    ask('Opening this backup replaces the emails saved in this browser.', 'Open backup', () => { store = { ...store, drafts: s.drafts, mine: s.mine, opt: { ...store.opt, ...s.opt }, current: s.mine[s.current] || original(s.current) ? s.current : 'weekly' }; if (!PLATFORMS[store.opt.platform]) store.opt.platform = 'mailchimp'; doc = load(store.current); last = JSON.stringify(doc); history.length = 0; $('undo').disabled = true; save(); drawAll(); toast('Backup opened'); });
  } catch { toast('That isn’t a backup from this builder.'); }
};

// ── Wiring ──
function drawTop() {
  const t = $('template'), mine = Object.entries(store.mine), g = (label, list) => { const o = el('optgroup', { label }); list.forEach(([v, n]) => o.append(el('option', { value: v, textContent: n }))); return o; };
  t.replaceChildren(g('Ready-made', CAMPAIGNS.map((c) => [c.id, c.name])), ...(mine.length ? [g('My emails', mine.map(([k, c]) => [k, c.name]))] : [])); t.value = store.current;
  $('goal').textContent = `Goal: ${doc.goal}`; $('reset').textContent = store.mine[store.current] ? 'Delete this email' : 'Start over';
  $('subject').value = doc.subject; $('preheader').value = doc.preheader;
  $('ideas').replaceChildren(...(doc.pairs || []).map((p) => el('button', { type: 'button', onclick: () => { doc.subject = p.subject; doc.preheader = p.preheader; $('subject').value = p.subject; $('preheader').value = p.preheader; changed(true); } }, el('b', { textContent: p.subject }), el('span', { textContent: p.preheader }))));
  for (const k of ['platform', 'address', 'imageHost']) $(k).value = store.opt[k] || '';
}
function drawAll() { drawTop(); drawSections(); paint(); }
$('template').onchange = (e) => switchTo(e.target.value);
$('copyas').onclick = () => { save(); let n = 2; const base = doc.name.replace(/ \d+$/, ''), names = new Set([...CAMPAIGNS, ...Object.values(store.mine)].map((c) => c.name)); while (names.has(`${base} ${n}`)) n++; const id = 'my-' + Date.now().toString(36); store.mine[id] = { ...clone(doc), id, name: `${base} ${n}` }; switchTo(id); toast(`Saved as “${base} ${n}”`); };
$('reset').onclick = () => { const id = store.current; store.mine[id] ? ask(`Delete “${doc.name}”?`, 'Delete email', () => { delete store.mine[id]; store.current = 'weekly'; doc = load('weekly'); last = JSON.stringify(doc); history.length = 0; $('undo').disabled = true; save(); drawAll(); }) : ask(`Go back to the original ${doc.name}? You can undo this.`, 'Start over', () => { doc = clone(original(id)); open = new Set([0]); changed(true); drawTop(); }); };
for (const k of ['subject', 'preheader']) $(k).oninput = () => { doc[k] = $(k).value; changed(); };
for (const k of ['platform', 'address', 'imageHost']) $(k).oninput = () => { store.opt[k] = $(k).value; save(); paint(); };
$('add').append(el('option', { value: '', textContent: 'Choose a section…' }), ...Object.entries(SECTIONS).map(([k, v]) => el('option', { value: k, textContent: v.label })));
$('add').onchange = (e) => { if (!e.target.value) return; doc.sections.push(newSection(e.target.value)); open = new Set([doc.sections.length - 1]); e.target.value = ''; changed(true); toast('Added at the end. Use the arrows to move it.'); };
Object.entries(PLATFORMS).forEach(([k, v]) => $('platform').append(el('option', { value: k, textContent: v.label })));
$('mode').onchange = paint; $('draft').onchange = paint;
document.querySelectorAll('[data-w]').forEach((b) => b.onclick = () => { width = +b.dataset.w; document.querySelectorAll('[data-w]').forEach((x) => x.setAttribute('aria-pressed', x === b)); $('phone').style.width = width + 'px'; size(); });
document.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => { document.body.dataset.tab = b.dataset.go; document.querySelectorAll('[data-go]').forEach((x) => x.setAttribute('aria-pressed', x === b)); scrollTo(0, 0); size(); });
new ResizeObserver(fit).observe($('stage'));
drawAll(); $('saved').textContent = '';
}
