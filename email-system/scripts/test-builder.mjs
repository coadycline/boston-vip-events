// Drives the builder the way a person would. Run: node scripts/test-builder.mjs [screenshot folder]
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const url = new URL('../builder/index.html', import.meta.url).href, shots = process.argv[2];
const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined, tmp = mkdtempSync(tmpdir() + '/s2s-');
const b = await chromium.launch({ proxy });
async function run(name, o) {
  const ctx = await b.newContext({ ...o, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.setDefaultTimeout(6000); await p.goto(url); await p.waitForTimeout(700); assert.deepEqual(errs, []);
  const mobile = name === 'mobile', tab = async (t) => { const n = p.locator(`[data-go=${t}]`); if (await n.isVisible()) await n.click(); }, shot = (n) => shots && p.screenshot({ path: `${shots}/builder-${name}-${n}.png` });
  const frame = p.frameLocator('#frame'), settle = () => p.waitForTimeout(650), noSideways = async () => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'page scrolls sideways');
  await noSideways(); await shot('edit');
  // a browser that saved a blank photo folder before hosting was set up still gets the crest
  await p.evaluate(() => { const k = 's2s-email-builder-v1', s = JSON.parse(localStorage.getItem(k) || '{}'); localStorage.setItem(k, JSON.stringify({ ...s, opt: { platform: 'mailchimp', address: '', imageHost: '' } })); });
  await p.reload(); await p.waitForTimeout(700); assert.deepEqual(await frame.locator('img[src^="data:image/png"]').evaluateAll((x) => x.map((i) => i.naturalWidth)), [232], 'crest shows in the preview');
  // every campaign renders with its own hero
  for (const v of await p.locator('#template option').evaluateAll((x) => x.map((i) => i.value))) { await p.selectOption('#template', v); await settle(); assert.ok((await frame.locator('body').innerText()).length > 400, v); }
  await p.selectOption('#template', 'exclusive'); await settle();
  // words, subject, escaping
  await p.fill('#subject', 'Hello {first} & friends <3'); await p.locator('#sections label:has-text("Headline") input').first().fill('A <b>test</b> & "quote"'); await settle();
  await tab('preview'); assert.equal((await frame.locator('h1').innerText()).toLowerCase(), 'a <b>test</b> & "quote"'); assert.match(await p.locator('#inbox').innerText(), /Hello Alex & friends <3/);
  await shot('preview'); await noSideways();
  await p.click('[data-w="720"]'); await settle(); await shot('preview-desktop'); await p.selectOption('#mode', 'invert'); await settle(); await shot('gmail-dark'); await p.selectOption('#mode', 'off'); await settle(); await shot('no-photos'); await p.selectOption('#mode', 'light');
  // undo, reorder, remove, add from calendar
  await tab('edit'); await p.click('#undo'); await settle(); assert.ok(!(await p.locator('#sections input').first().inputValue()).includes('<b>')); 
  const order = () => p.locator('#sections>.sec>.head .open b').allInnerTexts(), before = await order();
  await p.locator('#sections>.sec>.head .mv').nth(1).click(); await settle(); assert.deepEqual(await order(), [before[1], before[0], ...before.slice(2)]);
  await p.selectOption('#add', 'events'); await settle(); await p.click('text=Add from the calendar'); await p.fill('#q', 'mémoire'); await p.locator('#hits button').first().click(); await p.fill('#q', 'yankees'); await p.locator('#hits button').first().click(); await shot('calendar'); await p.click('#picker >> text=Close'); await settle();
  await tab('preview'); assert.match(await frame.locator('body').innerText(), /New York Yankees/); await tab('edit');
  // an uploaded photo is blocked until it has a web address
  await p.locator('#sections .open').nth(1).click();
  await p.locator('#sections input[type=file]').first().setInputFiles(new URL('../assets/images/coady.jpg', import.meta.url).pathname); await settle();
  await tab('export'); assert.match(await p.locator('#checks').innerText(), /needs a web address/); assert.ok(await p.locator('#copyhtml').isDisabled()); await shot('blocked');
  await tab('edit'); await p.locator('.own input').nth(0).fill('https://example.com/photo.jpg'); await p.locator('.own input').nth(1).fill('A photo'); await settle();
  // export on each platform
  await tab('export'); await noSideways();
  for (const pf of ['mailchimp', 'klaviyo', 'hubspot']) { await p.selectOption('#platform', pf); await p.waitForTimeout(100); assert.ok(await p.locator('#copyhtml').isEnabled(), pf + await p.locator('#checks').innerText()); }
  await p.selectOption('#platform', 'brevo'); assert.ok(await p.locator('#copyhtml').isDisabled(), 'Brevo needs an address'); await p.fill('#address', '1 Test Street, Boston, MA 02110');
  await p.click('#copyhtml'); const html = await p.evaluate(() => navigator.clipboard.readText()); assert.ok(html.startsWith('<!DOCTYPE html>') && html.includes('{{ unsubscribe }}') && html.includes('1 Test Street') && html.includes('https://example.com/photo.jpg') && html.includes('https://seatstosuites.com/email/crest.png') && !html.includes('data:image'));
  const dl = async (sel) => { const [d] = await Promise.all([p.waitForEvent('download'), p.click(sel)]); const f = `${tmp}/${name}-${d.suggestedFilename()}`; await d.saveAs(f); return f; };
  assert.equal(readFileSync(await dl('#dlhtml'), 'utf8'), html); assert.match(readFileSync(await dl('#dltext'), 'utf8'), /Unsubscribe: \{\{ unsubscribe \}\}/);
  await shot('export');
  // save as new, reload, backup and restore
  await tab('edit'); await p.click('#copyas'); await settle(); const backup = await (await tab('export'), dl('#dlproject')); await p.reload(); await p.waitForTimeout(600); assert.match(await p.locator('#template option:checked').innerText(), /Exclusive Experience Alert 2/);
  await p.click('#reset'); await p.click('#yes'); await settle(); assert.equal(await p.locator('#template option:checked').innerText(), 'Weekly Experience Guide');
  await tab('export'); await p.setInputFiles('#openproject', backup); await p.click('#yes'); await settle(); await tab('edit'); assert.match(await p.locator('#template option:checked').innerText(), /Alert 2/);
  writeFileSync(`${tmp}/bad.json`, '{"x":1}'); await tab('export'); await p.setInputFiles('#openproject', `${tmp}/bad.json`); await p.locator('#toast', { hasText: 'isn’t a backup' }).waitFor();
  assert.deepEqual(errs, []); await ctx.close(); return `${name}: passed`;
}
const r = await Promise.allSettled([run('desktop', { viewport: { width: 1440, height: 900 } }), run('mobile', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }), run('tablet', { viewport: { width: 1000, height: 900 } })]);
await b.close(); r.forEach((x) => console.log(x.value || x.reason.message)); if (r.some((x) => x.reason)) process.exit(1);
