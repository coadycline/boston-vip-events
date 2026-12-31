// Turns a campaign (plain data) into email HTML and plain text. Used by both the build script and the builder.
import { BRAND, COLOR, IMAGES, PLATFORMS, ADDRESS_BLANK } from './brand.mjs';

const C = COLOR;
const HEAD_FONT = "Anton,'HelveticaNeue-CondensedBlack',Impact,'Arial Narrow','Avenir Next Condensed',sans-serif-condensed,Arial,sans-serif";
const BODY_FONT = "Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
const PAD = 32;

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const lines = (s) => String(s || '').split('\n').map((x) => x.trim()).filter(Boolean);
const paras = (s) => String(s || '').replace(/\r/g, '').split(/\n{2,}/).map((x) => x.trim()).filter(Boolean);
export const slugify = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'campaign';
export const validLink = (u) => /^(https:\/\/[^\s/]+\.[^\s]+|tel:\+?[\d-]+|sms:\+?\d+\S*|mailto:\S+@\S+)$/i.test(String(u || '').trim());

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const day = (iso) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(iso || ''); return m ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3])) : null; };
// "Wednesday, January 13 · 7:00 PM". The "when" field, if filled in, replaces it word for word.
export function whenText(e, short) {
  if (e.when) return e.when;
  const d = day(e.date); if (!d) return e.time || '';
  const w = DAYS[d.getUTCDay()], m = MONTHS[d.getUTCMonth()];
  return `${short ? w.slice(0, 3) : w}, ${short ? m.slice(0, 3) : m} ${d.getUTCDate()}${e.time ? ` · ${e.time}` : ''}`;
}

// ── Section types: what the builder shows for each, and the values a new one starts with ───────────────────────
const F = {
  kicker: { k: 'kicker', label: 'Small gold line' }, title: { k: 'title', label: 'Headline' }, body: { k: 'body', label: 'Text', kind: 'area' },
  image: { k: 'image', label: 'Photo', kind: 'image' }, cta: { k: 'cta', label: 'Button text' }, url: { k: 'url', label: 'Button link', kind: 'url' },
};
const EVENT_FIELDS = [{ k: 'name', label: 'Event name' }, { k: 'date', label: 'Date', kind: 'date' }, { k: 'time', label: 'Time' }, { k: 'when', label: 'Date wording (replaces date and time)' }, { k: 'venue', label: 'Venue' }, { k: 'note', label: 'One-line note' }, F.image, { k: 'cta', label: 'Link text' }, { k: 'url', label: 'Link', kind: 'url' }];
export const SECTIONS = {
  hero: { label: 'Hero', fields: [F.image, F.kicker, F.title, F.body, F.cta, F.url], make: () => ({ image: 'arena', kicker: '', title: 'Exceptional events. Personalized experiences.', body: 'Tell us where you want to be. We’ll handle the rest.', cta: 'Request your experience', url: `${BRAND.site}/request` }) },
  letter: { label: 'Personal note', fields: [F.body, { k: 'sign', label: 'Sign as Coady', kind: 'check' }], make: () => ({ body: 'Hi {first},\n\nWrite your note here.', sign: true }) },
  featured: { label: 'Featured experience', fields: [F.image, F.kicker, { k: 'name', label: 'Event name' }, { k: 'date', label: 'Date', kind: 'date' }, { k: 'time', label: 'Time' }, { k: 'when', label: 'Date wording (replaces date and time)' }, { k: 'venue', label: 'Venue' }, { k: 'body', label: 'Short description', kind: 'area' }, { k: 'options', label: 'Experiences to ask about, one per line', kind: 'area' }, F.cta, F.url], make: () => ({ image: 'celtics', kicker: 'Featured experience', name: 'Event name', date: '', time: '', when: '', venue: 'Venue', body: '', options: 'Private suite\nClub seats', cta: 'Request access', url: `${BRAND.site}/request` }) },
  events: { label: 'Upcoming experiences', fields: [F.kicker, F.title, F.body, { k: 'style', label: 'Layout', kind: 'select', options: [['cards', 'Photo cards'], ['agenda', 'Calendar list']] }, F.cta, F.url], item: EVENT_FIELDS, make: () => ({ kicker: 'Coming up', title: 'Upcoming experiences', body: '', style: 'cards', items: [], cta: '', url: '' }) },
  services: { label: 'Concierge services', fields: [F.kicker, F.title], item: [{ k: 'name', label: 'Service' }, { k: 'note', label: 'Description' }, { k: 'cta', label: 'Link text' }, { k: 'url', label: 'Link', kind: 'url' }], make: () => ({ kicker: 'Concierge services', title: 'Curated beyond the event', items: [
    { name: 'Premium Seating', note: 'Club, floor and lower-level seats, matched to how you like to watch.', cta: 'See the calendar', url: `${BRAND.site}/events` },
    { name: 'Private Suites', note: 'Your own room above the action, with food and drinks arranged ahead.', cta: 'Request a suite', url: `${BRAND.site}/request` },
    { name: 'VIP Nightlife', note: 'Tables at Big Night Live, The Grand, Mémoire and more.', cta: 'Explore nightlife', url: `${BRAND.site}/nightlife` },
    { name: 'Corporate Experiences', note: 'Client nights and team outings, handled start to finish by one person.', cta: 'Plan a group night', url: `${BRAND.site}/#corporate` }] }) },
  steps: { label: 'How it works', fields: [F.kicker, F.title], item: [{ k: 'name', label: 'Step' }, { k: 'note', label: 'Description' }], make: () => ({ kicker: 'How it works', title: 'One request. One person. One total.', items: [
    { name: 'Tell us the occasion', note: 'Share the event, your guests and your budget.' },
    { name: 'We source privately', note: 'Your request goes through a trusted network of hospitality partners.' },
    { name: 'You approve the proposal', note: 'Personalized options in writing with one all-in total. Nothing is due until you say yes.' }] }) },
  insider: { label: 'Insider List', fields: [F.kicker, F.title, F.body, { k: 'perks', label: 'What members receive, one per line', kind: 'area' }, F.cta, F.url], make: () => ({ kicker: 'The Insider List', title: 'Be first to hear', body: 'Private invitations, by text and email, a few times a season.', perks: 'Exclusive experience alerts\nLast-minute opportunities\nUpcoming event announcements\nPremium hospitality opportunities', cta: 'Join the Insider List', url: `${BRAND.site}/#insider` }) },
  concierge: { label: 'Personal concierge', fields: [F.image, F.kicker, F.title, F.body, { k: 'phone', label: 'Show the phone number', kind: 'check' }, F.cta, F.url], make: () => ({ image: 'coady-portrait', kicker: 'Your concierge', title: 'One person who makes it happen', body: 'Coady Cline has spent 20+ years in Boston hospitality. Send the experience you’re looking for, and he’ll come back with a straight answer on how to make it happen.', phone: true, cta: 'Contact your concierge', url: `${BRAND.site}/request` }) },
  text: { label: 'Text and button', fields: [F.kicker, F.title, F.body, F.cta, F.url, { k: 'quiet', label: 'Show as a text link, not a button', kind: 'check' }], make: () => ({ kicker: '', title: 'Your headline', body: 'Your text.', cta: '', url: '', quiet: false }) },
  photo: { label: 'Photo', fields: [F.image, { k: 'body', label: 'Caption' }], make: () => ({ image: 'suite-view', body: '' }) },
};
export const newSection = (type) => ({ type, ...SECTIONS[type].make() });

// ── Links and images ───────────────────────────────────────────────────────────────────────────────────────────
// Adds campaign tracking to links on seatstosuites.com. The site already saves utm_ values with each request.
function track(url, ctx) {
  const u = String(url || '').trim();
  if (!ctx.campaign || !/^https:\/\/(www\.)?seatstosuites\.com(\/|$|\?|#)/i.test(u) || /utm_/.test(u)) return u;
  const [base, hash] = u.split('#');
  const b = /^https:\/\/[^/?]+$/.test(base) ? base + '/' : base;
  return `${b}${b.includes('?') ? '&' : '?'}utm_source=newsletter&utm_medium=email&utm_campaign=${ctx.campaign}${hash ? '#' + hash : ''}`;
}
// An image is a library key ("arena") or { src, alt, w, h, local } for one the user supplied.
export function imageInfo(v) {
  if (!v) return null;
  if (typeof v === 'string') return IMAGES[v] ? { key: v, ...IMAGES[v] } : null;
  if (v.key && IMAGES[v.key]) return { key: v.key, ...IMAGES[v.key], alt: v.alt || IMAGES[v.key].alt };
  return v.src || v.local ? { src: v.src || '', local: v.local || '', alt: v.alt || '', w: v.w || 1200, h: v.h || 600 } : null;
}
function img(v, width, ctx, { cls = '', radius = 0, align = '' } = {}) {
  const i = imageInfo(v); if (!i) return '';
  const tag = (src, w, h, alt) => `<img src="${esc(src)}" width="${width}" height="${Math.round(width * h / w)}" alt="${esc(alt)}"${cls ? ` class="${cls}"` : ''} style="display:block;width:100%;max-width:${width}px;height:auto;border:0;outline:none;text-decoration:none;${radius ? `border-radius:${radius}px;` : ''}${align}font-family:${BODY_FONT};font-size:15px;line-height:22px;color:${C.muted}">`;
  if (!i.key) return tag((ctx.preview && i.local) || i.src, i.w, i.h, i.alt);
  if (ctx.preview && ctx.localImages && ctx.localImages[i.key]) return tag(ctx.localImages[i.key], i.w, i.h, i.alt);
  if (ctx.imageHost) return tag(`${ctx.imageHost}/${i.key}.jpg`, i.w, i.h, i.alt);
  if (i.mso === undefined) return tag(BRAND.site + i.url, i.w, i.h, i.alt);
  const m = i.mso && IMAGES[i.mso]; // Outlook for Windows can't show WebP
  return `<!--[if !mso]><!-->${tag(BRAND.site + i.url, i.w, i.h, i.alt)}<!--<![endif]-->${m ? `<!--[if mso]>${tag(BRAND.site + m.url, m.w, m.h, m.alt)}<![endif]-->` : ''}`;
}

// ── Small building blocks ──────────────────────────────────────────────────────────────────────────────────────
const kicker = (t, color = C.gold) => (t ? `<p class="gold" style="margin:0 0 12px;font-family:${BODY_FONT};font-size:14px;line-height:20px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:${color}">${esc(t)}</p>` : '');
const heading = (t, size = 32, tag = 'h2') => (t ? `<${tag} class="white ${size > 36 ? 'h1' : 'h2'}" style="margin:0;font-family:${HEAD_FONT};font-size:${size}px;line-height:${Math.round(size * 1.18)}px;font-weight:400;letter-spacing:.01em;text-transform:uppercase;color:${C.white}">${esc(t)}</${tag}>` : '');
const P = (html, { top = 0, size = 17, color = C.text } = {}) => `<p class="${color === C.white ? 'white' : 'text'}" style="margin:${top}px 0 0;font-family:${BODY_FONT};font-size:${size}px;line-height:${Math.round(size * 1.6)}px;color:${color}">${html}</p>`;
const body = (s, top = 14) => paras(s).map((p, i) => P(esc(p).replace(/\n/g, '<br>'), { top: i ? 16 : top })).join('\n');
// Works in Outlook (VML) and everywhere else (padded link).
function button(text, url, ctx, { center = false, top = 28 } = {}) {
  if (!text || !url) return '';
  const label = String(text).toUpperCase(), w = Math.max(220, Math.round(label.length * 11.2) + 64), href = esc(track(url, ctx));
  const s = `font-family:${BODY_FONT};font-size:16px;font-weight:700;letter-spacing:.05em`;
  return `<table role="presentation" class="btn" cellpadding="0" cellspacing="0" border="0"${center ? ' align="center"' : ''} style="margin-top:${top}px;border-collapse:separate"><tr><td class="btn-cell" align="center" bgcolor="${C.gold}" style="border-radius:10px;background-color:${C.gold}">
<!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${href}" style="height:52px;v-text-anchor:middle;width:${w}px" arcsize="19%" stroke="f" fillcolor="${C.gold}"><w:anchorlock/><center style="color:${C.ink};font-family:Arial,sans-serif;font-size:16px;font-weight:bold;letter-spacing:1px">${esc(label)}</center></v:roundrect><![endif]-->
<!--[if !mso]><!--><a href="${href}" class="btn-a" style="display:block;padding:16px 30px;${s};line-height:20px;color:${C.ink};text-decoration:none;text-align:center;border-radius:10px">${esc(label)}</a><!--<![endif]-->
</td></tr></table>`;
}
const textLink = (t, u, ctx, top = 10) => (t && u ? `<p style="margin:${top}px 0 0;font-family:${BODY_FONT};font-size:16px;line-height:24px"><a href="${esc(track(u, ctx))}" class="gold" style="display:inline-block;padding:8px 0;font-weight:600;color:${C.gold};text-decoration:underline;text-underline-offset:4px">${esc(t)}</a></p>` : '');
const row = (inner, { top = 0, bottom = 0, side = PAD } = {}) => `<tr><td class="px" style="padding:${top}px ${side}px ${bottom}px">${inner}</td></tr>`;
const rule = `<tr><td class="px" style="padding:0 ${PAD}px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="line" height="1" style="height:1px;font-size:0;line-height:0;border-top:1px solid ${C.line}">&nbsp;</td></tr></table></td></tr>`;
// Two columns that stack without media queries, so they also stack in apps that strip them.
const columns = (a, b, wa, wb, valign = 'top') => `<!--[if mso]><table role="presentation" width="${wa + wb}" cellpadding="0" cellspacing="0" border="0"><tr><td width="${wa}" valign="${valign}"><![endif]--><div class="col" style="display:inline-block;width:100%;max-width:${wa}px;vertical-align:${valign}">${a}</div><!--[if mso]></td><td width="${wb}" valign="${valign}"><![endif]--><div class="col" style="display:inline-block;width:100%;max-width:${wb}px;vertical-align:${valign}">${b}</div><!--[if mso]></td></tr></table><![endif]-->`;
const box = (inner, pad = '0') => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="cell" style="padding:${pad}">${inner}</td></tr></table>`;
const ticks = (s) => (lines(s).length ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:18px">${lines(s).map((t) => `<tr><td valign="top" class="gold" style="padding:5px 12px 5px 0;font-family:${BODY_FONT};font-size:16px;line-height:24px;color:${C.gold}">&#10003;</td><td class="white" style="padding:5px 0;font-family:${BODY_FONT};font-size:16px;line-height:24px;color:${C.white}">${esc(t)}</td></tr>`).join('')}</table>` : '');

// ── Section renderers. Each returns table rows. ────────────────────────────────────────────────────────────────
const R = {
  hero: (s, c, first) => `<tr><td>${img(s.image, 640, c, { cls: 'hero-img' })}</td></tr>
${row(`${kicker(s.kicker)}${heading(s.title, 42, first ? 'h1' : 'h2')}${body(s.body, 16)}${button(s.cta, s.url, c)}`, { top: s.image ? 26 : 40, bottom: 52 })}`,

  letter: (s, c) => row(`${paras(s.body).map((p, i) => P(esc(p).replace(/\n/g, '<br>'), { top: i ? 18 : 0 })).join('\n')}${s.sign ? P(`${BRAND.person}<br><span class="muted" style="font-size:15px;font-weight:400;color:${C.muted}">${esc(BRAND.role)}, ${BRAND.name}</span>`, { top: 26, color: C.white }).replace('style="', 'style="font-weight:600;') : ''}`, { top: 36, bottom: 44 }),

  featured: (s, c) => row(`<table role="presentation" class="card" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.card}" style="background-color:${C.card};border:1px solid ${C.line};border-radius:16px;border-collapse:separate;overflow:hidden">
<tr><td>${img(s.image, 574, c, { cls: 'card-img', radius: 0 })}</td></tr>
<tr><td class="card-pad" style="padding:28px 28px 32px">${kicker(s.kicker)}${heading(s.name, 32)}
${whenText(s) ? P(esc(whenText(s)), { top: 14, color: C.white }) : ''}${s.venue ? P(esc(s.venue), { top: 0, color: C.muted }) : ''}
${body(s.body, 16)}
${lines(s.options).length ? `${P('Experiences to ask about', { top: 22, size: 16, color: C.muted })}${ticks(s.options).replace('margin-top:18px', 'margin-top:4px')}` : ''}
${button(s.cta, s.url, c)}</td></tr></table>`, { bottom: 52, side: PAD }),

  events: (s, c) => {
    const head = s.title || s.kicker || s.body ? row(`${kicker(s.kicker)}${heading(s.title)}${body(s.body, 12)}`, { top: 48, bottom: 28 }) : '';
    const items = (s.items || []).map((e, i) => {
      if (s.style === 'agenda') {
        const d = day(e.date);
        const tile = d ? `<table role="presentation" width="60" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate"><tr><td align="center" class="tile-top" bgcolor="${C.gold}" style="background-color:${C.gold};border-radius:9px 9px 0 0;padding:3px 0;font-family:${BODY_FONT};font-size:13px;line-height:18px;font-weight:700;color:${C.ink}">${MONTHS[d.getUTCMonth()].slice(0, 3)}</td></tr><tr><td align="center" class="tile" bgcolor="#ffffff" style="background-color:#ffffff;border-radius:0 0 9px 9px;padding:4px 0 6px;font-family:${BODY_FONT};font-size:22px;line-height:26px;font-weight:700;color:${C.ink}">${d.getUTCDate()}</td></tr></table>` : '&nbsp;';
        const sub = e.when || [d && DAYS[d.getUTCDay()], e.time].filter(Boolean).join(' · ');
        return `${i ? rule : ''}<tr><td class="px" style="padding:18px ${PAD}px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td width="80" valign="top">${tile}</td><td valign="top"><p class="white" style="margin:0;font-family:${BODY_FONT};font-size:18px;line-height:25px;font-weight:600;color:${C.white}">${e.url ? `<a href="${esc(track(e.url, c))}" class="white" style="color:${C.white};text-decoration:none">${esc(e.name)}</a>` : esc(e.name)}</p>${P(esc([sub, e.venue].filter(Boolean).join(' · ')), { size: 16, color: C.muted, top: 2 })}${e.note ? P(esc(e.note), { size: 16 }) : ''}</td></tr></table></td></tr>`;
      }
      const text = `<p class="gold" style="margin:0 0 6px;font-family:${BODY_FONT};font-size:16px;line-height:24px;font-weight:600;color:${C.gold}">${esc(whenText(e, true) || e.venue)}</p><h3 class="white" style="margin:0;font-family:${BODY_FONT};font-size:20px;line-height:27px;font-weight:600;color:${C.white}">${esc(e.name)}</h3>${whenText(e) && e.venue ? P(esc(e.venue), { size: 16, color: C.muted, top: 2 }) : ''}${e.note ? P(esc(e.note), { size: 16, top: 6 }) : ''}${textLink(e.cta, e.url, c, 4)}`;
      return `<tr><td class="px" style="padding:0 ${PAD}px 16px"><table role="presentation" class="card" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.card}" style="background-color:${C.card};border:1px solid ${C.line};border-radius:14px;border-collapse:separate;overflow:hidden"><tr><td style="font-size:0;line-height:0">${imageInfo(e.image) ? columns(box(img(e.image, 240, c, { cls: 'card-img inset', radius: 8 }), '18px 0 18px 18px').replace('class="cell"', 'class="flush"'), box(text, '18px 20px 14px 22px'), 260, 314, 'middle') : box(text, '20px 24px 16px')}</td></tr></table></td></tr>`;
    }).join('\n');
    return head + items + (s.cta && s.url ? row(button(s.cta, s.url, c, { top: s.style === 'agenda' ? 20 : 12 }), { bottom: 52 }) : '<tr><td height="36" style="height:36px;font-size:0;line-height:0">&nbsp;</td></tr>');
  },

  services: (s, c) => {
    const it = (s.items || []).map((x) => box(`<h3 class="white" style="margin:0;font-family:${BODY_FONT};font-size:19px;line-height:26px;font-weight:600;color:${C.white}">${esc(x.name)}</h3>${P(esc(x.note), { size: 16, top: 6 })}${textLink(x.cta, x.url, c, 4)}`, '20px 20px 6px 0'));
    let rows = ''; for (let i = 0; i < it.length; i += 2) rows += columns(it[i], it[i + 1] || '', 288, 288);
    return rule + row(`${kicker(s.kicker)}${heading(s.title)}`, { top: 48 }) + `<tr><td class="px" style="padding:4px ${PAD}px 44px;font-size:0;line-height:0">${rows}</td></tr>`;
  },

  steps: (s) => rule + row(`${kicker(s.kicker)}${heading(s.title)}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:20px">${(s.items || []).map((x, i) => `<tr><td width="48" valign="top" class="gold" style="padding:12px 0;font-family:${HEAD_FONT};font-size:26px;line-height:30px;color:${C.gold}">${i + 1}</td><td style="padding:12px 0"><h3 class="white" style="margin:0;font-family:${BODY_FONT};font-size:19px;line-height:28px;font-weight:600;color:${C.white}">${esc(x.name)}</h3>${P(esc(x.note), { size: 16, top: 2 })}</td></tr>`).join('')}</table>`, { top: 48, bottom: 44 }),

  insider: (s, c) => row(`<table role="presentation" class="card gold-line" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.card}" style="background-color:${C.card};border:1px solid ${C.lineGold};border-radius:16px;border-collapse:separate"><tr><td class="card-pad" style="padding:34px 32px 36px">${kicker(s.kicker)}${heading(s.title)}${body(s.body, 12)}${ticks(s.perks)}${button(s.cta, s.url, c)}</td></tr></table>`, { top: 12, bottom: 52 }),

  concierge: (s, c) => {
    const text = box(`${kicker(s.kicker)}${heading(s.title, 30)}${body(s.body, 14)}${s.phone ? P(`Text or call <a href="tel:${BRAND.tel}" class="white" style="color:${C.white};font-weight:600;text-decoration:underline;text-underline-offset:4px">${BRAND.phone}</a>`, { top: 14 }) : ''}${button(s.cta, s.url, c, { top: 24 })}`, '20px 0 0');
    return rule + `<tr><td class="px" style="padding:36px ${PAD}px 52px;font-size:0;line-height:0">${imageInfo(s.image) ? columns(img(s.image, 220, c, { cls: 'portrait' }), text.replace('padding:20px 0 0', 'padding:20px 0 0 28px').replace('class="cell"', 'class="cell stack-pad"'), 220, 356, 'middle') : text}</td></tr>`;
  },

  text: (s, c) => row(`${kicker(s.kicker)}${heading(s.title)}${body(s.body, s.title ? 14 : 0)}${s.quiet ? textLink(s.cta, s.url, c) : button(s.cta, s.url, c)}`, { top: 44, bottom: 48 }),
  photo: (s, c) => `<tr><td class="px" style="padding:12px ${PAD}px 40px">${img(s.image, 576, c, { radius: 14, cls: 'round' })}${s.body ? P(esc(s.body), { size: 15, color: C.muted, top: 10 }) : ''}</td></tr>`,
};

const COMMENT = Object.fromEntries(Object.entries(SECTIONS).map(([k, v]) => [k, v.label.toUpperCase()]));

const STYLE = (webFont) => `
${webFont ? `@media screen{
@font-face{font-family:Anton;font-style:normal;font-weight:400;src:url(https://fonts.gstatic.com/s/anton/v27/1Ptgg87LROyAm3Kz-C8CSKlv.woff2) format('woff2')}
@font-face{font-family:Inter;font-style:normal;font-weight:400 700;src:url(https://fonts.gstatic.com/s/inter/v21/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7W0Q5nw.woff2) format('woff2')}
}` : ''}
:root{color-scheme:dark;supported-color-schemes:dark}
body,table,td,a{-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%}
table,td{mso-table-lspace:0;mso-table-rspace:0}
img{-ms-interpolation-mode:bicubic}
a[x-apple-data-detectors]{color:inherit!important;text-decoration:none!important;font:inherit!important}
.hero-img{-webkit-mask-image:linear-gradient(#000 62%,rgba(0,0,0,0));mask-image:linear-gradient(#000 62%,rgba(0,0,0,0))}
.portrait{-webkit-mask-image:linear-gradient(#000 78%,rgba(0,0,0,0));mask-image:linear-gradient(#000 78%,rgba(0,0,0,0))}
.h1,.h2{text-wrap:balance}
[data-ogsc] .white{color:#ffffff!important}
[data-ogsc] .text{color:${C.text}!important}
[data-ogsc] .muted{color:${C.muted}!important}
[data-ogsc] .gold{color:${C.gold}!important}
[data-ogsc] .btn-a{color:${C.ink}!important}
[data-ogsb] .page{background-color:${C.bg}!important}
[data-ogsb] .card{background-color:${C.card}!important}
[data-ogsb] .btn-cell,[data-ogsb] .tile-top{background-color:${C.gold}!important}
@media only screen and (max-width:600px){
.wrap{width:100%!important}
.px{padding-left:20px!important;padding-right:20px!important}
.col{display:block!important;max-width:100%!important}
.card-img,.round{max-width:100%!important;width:100%!important}
.flush{padding:0!important}
.inset{border-radius:0!important}
.portrait{max-width:210px!important;margin:0 auto!important}
.stack-pad{padding-left:0!important}
.card-pad{padding:24px 20px 28px!important}
.btn{width:100%!important}
.btn-a{padding:17px 12px!important}
.h1{font-size:38px!important;line-height:45px!important}
.h2{font-size:30px!important;line-height:36px!important}
}`.trim();

function tagsFor(opt) {
  const p = PLATFORMS[opt.platform] || PLATFORMS.generic, own = String(opt.address || '').trim();
  return { ...p, addressText: own ? `${BRAND.legal}, ${own}` : p.address ? (/site_settings/.test(p.address) || opt.platform === 'mailchimp' ? p.address : `${BRAND.legal}, ${p.address}`) : `${BRAND.legal}, ${ADDRESS_BLANK}` };
}
// opt: { platform, address, imageHost, browserLink, webFont, preview, localImages, reason }
export function render(campaign, opt = {}) {
  const t = tagsFor(opt), c = { campaign: slugify(campaign.slug || campaign.name), imageHost: String(opt.imageHost || '').trim().replace(/\/+$/, ''), preview: !!opt.preview, localImages: opt.localImages };
  const sections = campaign.sections || [];
  const reason = opt.reason || `You’re receiving this because you agreed to hear from ${BRAND.name}.`;
  const site = track(BRAND.site + '/', c);
  const flink = (label, url, cls = 'muted') => `<a href="${esc(url)}" class="${cls}" style="display:inline-block;padding:6px 0;color:${cls === 'gold' ? C.gold : C.muted};text-decoration:underline;text-underline-offset:3px">${esc(label)}</a>`;
  const foot = (html, top = 14, size = 14) => `<p class="muted" style="margin:${top}px 0 0;font-family:${BODY_FONT};font-size:${size}px;line-height:${size + 8}px;color:${C.muted}">${html}</p>`;
  const dot = ' &nbsp;&middot;&nbsp; ';
  const crest = c.imageHost ? `<a href="${esc(site)}"><img src="${(c.preview && c.localImages && c.localImages.crest) || `${esc(c.imageHost)}/crest.png`}" width="34" height="48" alt="" style="display:block;margin:0 auto 10px;border:0"></a>` : '';
  const word = (size) => `<a href="${esc(site)}" class="gold" style="font-family:${HEAD_FONT};font-size:${size}px;line-height:${size + 8}px;letter-spacing:.08em;color:${C.gold};text-decoration:none;text-transform:uppercase">${BRAND.wordmark}</a>`;
  const showBrowser = opt.browserLink !== false && t.browser;
  let h1 = false;
  const main = sections.filter((s) => R[s.type] && !s.hidden).map((s) => {
    const first = s.type === 'hero' && !h1; if (first) h1 = true;
    return `<!-- ===== ${COMMENT[s.type]} : start ===== -->\n${R[s.type](s, c, first)}\n<!-- ===== ${COMMENT[s.type]} : end ===== -->`;
  }).join('\n\n');
  let html = `${t.head || ''}<!DOCTYPE html>
<html lang="en" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="format-detection" content="telephone=no,date=no,address=no,email=no">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<title>${esc(String(campaign.subject || campaign.name).replace(/\{first\}/g, 'you'))}</title>
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:AllowPNG/><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><style>td,p,a,span{font-family:Arial,sans-serif!important}h1,h2{font-family:Impact,'Arial Narrow',Arial,sans-serif!important}</style><![endif]-->
<style>
${STYLE(opt.webFont !== false)}
</style>
</head>
<body id="body" class="page" bgcolor="${C.bg}" style="margin:0;padding:0;width:100%;background-color:${C.bg}">
<!-- ===== PREHEADER (hidden preview text) ===== -->
<div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:${C.bg}">${esc(campaign.preheader)}${'&#8199;&#847; '.repeat(40)}</div>
<table role="presentation" class="page" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.bg}" style="background-color:${C.bg}"><tr><td align="center">
<!--[if mso]><table role="presentation" width="640" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table role="presentation" class="wrap" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:640px;margin:0 auto">

<!-- ===== HEADER : start ===== -->
<tr><td class="px" align="center" style="padding:${showBrowser ? 14 : 30}px ${PAD}px 24px">${showBrowser ? `<p style="margin:0 0 12px;font-family:${BODY_FONT};font-size:14px;line-height:22px">${flink('View in browser', t.browser)}</p>` : ''}${crest}${word(22)}</td></tr>
<!-- ===== HEADER : end ===== -->

${main}

<!-- ===== FOOTER : start (keep the address and unsubscribe link) ===== -->
${rule}
<tr><td class="px" align="center" style="padding:40px ${PAD}px 48px;text-align:center">
${word(20)}
${foot(flink('SeatsToSuites.com', site, 'gold'), 14, 15)}
${foot(BRAND.instagram.map(([l, u]) => flink(l, u, 'gold')).join(dot), 2, 15)}
${foot([flink(BRAND.phone, `tel:${BRAND.tel}`), flink(BRAND.email, `mailto:${BRAND.email}`)].join(dot), 2, 15)}
${foot(`${esc(reason)}<br>${[t.preferences && flink('Manage email preferences', t.preferences), flink('Unsubscribe', t.unsubscribe)].filter(Boolean).join(dot)}`, 22)}
${foot(esc(t.addressText).replace(/&quot;/g, '"'), 8)}
${foot([flink('Privacy Policy', `${BRAND.site}/privacy`), flink('Terms of Service', `${BRAND.site}/terms`)].join(dot), 2)}
${foot(esc(BRAND.disclosure), 22, 13)}
${foot(esc(BRAND.independence), 10, 13)}
</td></tr>
<!-- ===== FOOTER : end ===== -->

</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</body>
</html>
`;
  html = html.replace(/\{first\}/g, () => t.first);
  const swap = (s) => String(s || '').replace(/\{first\}/g, () => t.subjectFirst);
  return { html, text: renderText(sections, c, t, reason).replace(/\{first\}/g, () => t.first), subject: swap(campaign.subject), preheader: swap(campaign.preheader), bytes: new TextEncoder().encode(html).length };
}

// ── Plain-text companion ───────────────────────────────────────────────────────────────────────────────────────
function renderText(sections, c, t, reason) {
  const link = (a, b) => (a && b ? `${a}:\n${track(b, c)}` : '');
  const up = (s) => (s ? String(s).toUpperCase() : '');
  const join = (...a) => a.flat().filter(Boolean).join('\n');
  const T = {
    hero: (s) => [up(s.title), s.body, link(s.cta, s.url)],
    letter: (s) => [s.body, s.sign ? `${BRAND.person}\n${BRAND.role}, ${BRAND.name}` : ''],
    featured: (s) => [join(up(s.kicker), s.name, whenText(s), s.venue), s.body, lines(s.options).length ? join('Experiences to ask about:', lines(s.options).map((x) => `- ${x}`)) : '', link(s.cta, s.url)],
    events: (s) => [up(s.title), s.body, ...(s.items || []).map((e) => join(e.name, [whenText(e), e.venue].filter(Boolean).join(' · '), e.note, s.style === 'agenda' ? '' : e.url && track(e.url, c))), link(s.cta, s.url)],
    services: (s) => [up(s.title), ...(s.items || []).map((x) => join(x.name, x.note, x.url && track(x.url, c)))],
    steps: (s) => [up(s.title), ...(s.items || []).map((x, i) => join(`${i + 1}. ${x.name}`, x.note))],
    insider: (s) => [up(s.title), s.body, lines(s.perks).map((x) => `- ${x}`).join('\n'), link(s.cta, s.url)],
    concierge: (s) => [up(s.title), s.body, s.phone ? `Text or call ${BRAND.phone}` : '', link(s.cta, s.url)],
    text: (s) => [up(s.title), s.body, link(s.cta, s.url)],
    photo: () => [],
  };
  const blocks = sections.filter((s) => T[s.type] && !s.hidden).map((s) => T[s.type](s).filter(Boolean).join('\n\n')).filter(Boolean);
  return [BRAND.wordmark, ...blocks,
    [`${BRAND.site.replace('https://', '')}\nInstagram: @seatstosuites and @theviphost\n${BRAND.phone} · ${BRAND.email}`, reason,
      [t.browser && `View in browser: ${t.browser}`, t.preferences && `Manage email preferences: ${t.preferences}`, `Unsubscribe: ${t.unsubscribe}`].filter(Boolean).join('\n'),
      t.addressText, `Privacy Policy: ${BRAND.site}/privacy\nTerms of Service: ${BRAND.site}/terms`, BRAND.disclosure, BRAND.independence].join('\n\n')].join('\n\n----------------------------------------\n\n') + '\n';
}

// ── Readiness checks shown in the builder and used by npm run check ────────────────────────────────────────────
// Returns [{ level: 'stop' | 'warn', text }]. "stop" items must be fixed before the email can go out.
export function review(campaign, opt = {}, today = new Date().toLocaleDateString('en-CA')) {
  const out = [], stop = (text) => out.push({ level: 'stop', text }), warn = (text) => out.push({ level: 'warn', text });
  const p = PLATFORMS[opt.platform] || PLATFORMS.generic, host = String(opt.imageHost || '').trim();
  if (opt.platform === 'generic' || !opt.platform) warn('Generic export: replace each {{tag}} with your platform’s own, or pick your platform.');
  if (!p.address && !String(opt.address || '').trim()) stop('Add your business mailing address. The law requires one in marketing email.');
  if (host && !/^https:\/\/[^\s]+\.[^\s]+$/.test(host)) stop('The image folder link must start with https://');
  if (!String(campaign.subject || '').trim()) stop('Write a subject line.'); else if (campaign.subject.length > 60) warn(`Subject line is ${campaign.subject.length} characters. Phones cut it off around 40 to 50.`);
  if (!String(campaign.preheader || '').trim()) stop('Write preview text.'); else if (campaign.preheader.length > 110) warn(`Preview text is ${campaign.preheader.length} characters. Keep it under 110.`);
  const secs = (campaign.sections || []).filter((s) => !s.hidden), buttons = new Set();
  if (!secs.length) stop('Add at least one section.');
  for (const s of secs) {
    const name = SECTIONS[s.type] ? SECTIONS[s.type].label : s.type, bits = [s, ...(s.items || [])];
    if (s.cta && s.url && !s.quiet) buttons.add(`${s.cta}`.toLowerCase());
    if (s.type === 'events' && !(s.items || []).length) stop(`${name}: add an event or remove the section.`);
    for (const x of bits) {
      const at = x === s ? name : `${name}, “${x.name || 'untitled'}”`;
      if (x.cta && !x.url) stop(`${at}: “${x.cta}” has no link.`);
      if (x.url && !validLink(x.url)) stop(`${at}: “${x.url}” isn’t a complete link. Start with https://`);
      if (x.url && !x.cta && s.type !== 'events') warn(`${at}: there’s a link but no button text, so no button shows.`);
      if (x.date && x.date < today) stop(`${at}: the date (${whenText({ date: x.date }, true)}) has passed.`);
      if (/\bTB[AD]\b/i.test(`${x.time} ${x.when}`)) warn(`${at}: date or time isn’t confirmed yet.`);
      if (x.image && typeof x.image === 'object') {
        if (x.image.local && !x.image.src) stop(`${at}: your uploaded photo needs a web address. Upload it to your email platform, then paste its link.`);
        else if (x.image.src && !/^https:\/\//.test(x.image.src)) stop(`${at}: photo links must start with https://`);
        if ((x.image.src || x.image.local) && !x.image.alt) warn(`${at}: describe the photo for people who can’t see it.`);
      }
    }
    const blanks = JSON.stringify({ ...s, image: '', items: (s.items || []).map((i) => ({ ...i, image: '' })) }).match(/\[[A-Za-z][^\]"\n{}]{1,60}\]/g);
    if (blanks) stop(`${name}: fill in ${[...new Set(blanks)].join(', ')}`);
  }
  if (buttons.size > 2) warn(`This email has ${buttons.size} different buttons. One main action usually works better.`);
  const words = JSON.stringify(secs);
  if (/guarantee|sold out|only \d+ (left|remain)/i.test(words)) warn('Check any claim about scarcity or guaranteed access. Say it only if it’s true today.');
  const size = render(campaign, opt).bytes;
  if (size > 100000) warn(`The email is ${Math.round(size / 1024)} KB. Gmail cuts off emails over 102 KB, so remove a section.`);
  return out;
}
