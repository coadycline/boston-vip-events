// Screenshots every generic template: desktop and phone, plus a gallery page. Run after a build: npm run previews
// Needs Playwright with Chromium. Photos load from seatstosuites.com, so it needs a connection too.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CAMPAIGNS } from '../src/campaigns.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('../', import.meta.url)), only = process.argv[2];
const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined;
const b = await chromium.launch({ proxy }), report = [];
const views = [['desktop', { viewport: { width: 760, height: 900 }, deviceScaleFactor: 1.5 }], ['mobile', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: true }]];
for (const [name, o] of views) {
  mkdirSync(`${root}previews/${name}`, { recursive: true });
  const ctx = await b.newContext(o);
  await Promise.all(CAMPAIGNS.filter((c) => !only || c.file.includes(only)).map(async (c) => {
    const p = await ctx.newPage(), bad = [];
    p.on('response', (r) => { if (r.status() >= 400) bad.push(r.url()); });
    await p.setContent(readFileSync(`${root}templates/generic/${c.file}.html`, 'utf8'), { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    const m = await p.evaluate(() => ({ wide: document.documentElement.scrollWidth > innerWidth, broken: [...document.images].filter((i) => !i.naturalWidth).map((i) => i.src), small: [...document.querySelectorAll('a.btn-a')].filter((a) => a.getBoundingClientRect().height < 44).length }));
    await p.screenshot({ path: `${root}previews/${name}/${c.file}.jpg`, type: 'jpeg', quality: 74, fullPage: true });
    report.push(`${name} ${c.file}: ${m.wide ? 'SCROLLS SIDEWAYS' : 'fits'}, ${m.broken.length + bad.length} broken images, ${m.small} small buttons`);
    await p.close();
  }));
}
writeFileSync(`${root}previews/index.html`, `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Email previews</title><style>body{margin:0;padding:24px;background:#17130e;color:#fff;font:16px/1.5 Inter,system-ui,sans-serif}h2{margin:48px 0 4px}p{margin:0 0 16px;color:#b3aca0}div{display:flex;flex-wrap:wrap;gap:20px;align-items:flex-start}img{border-radius:12px;max-width:100%;height:auto}</style><h1>Email previews</h1>${CAMPAIGNS.map((c) => `<h2>${c.name}</h2><p>${c.goal}</p><div><img loading="lazy" width="300" src="mobile/${c.file}.jpg" alt="${c.name} on a phone"><img loading="lazy" width="580" src="desktop/${c.file}.jpg" alt="${c.name} on desktop"></div>`).join('')}</html>`);
await b.close(); console.log(report.sort().join('\n'));
if (report.some((r) => !/fits, 0 broken images, 0 small/.test(r))) process.exit(1);
