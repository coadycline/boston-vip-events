// Builds every deliverable from src/. Run: npm run build
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { CAMPAIGNS } from '../src/campaigns.mjs';
import { PLATFORMS } from '../src/brand.mjs';
import { render } from '../src/engine.mjs';
import { settings } from '../settings.mjs';

const root = new URL('../', import.meta.url), at = (p) => new URL(p, root);
const put = (p, s) => { mkdirSync(new URL('./', at(p)), { recursive: true }); writeFileSync(at(p), s); };
for (const d of ['templates', 'text']) rmSync(at(d), { recursive: true, force: true });

for (const platform of Object.keys(PLATFORMS)) for (const c of CAMPAIGNS) {
  const r = render(c, { ...settings, platform });
  put(`templates/${platform}/${c.file}.html`, r.html);
  put(`text/${platform}/${c.file}.txt`, r.text);
}
put('docs/subject-lines.md', `# Subject lines and preview text\n\nFive pairs per campaign. Generated from \`src/campaigns.mjs\`.\n\n${CAMPAIGNS.map((c) => `## ${c.name}\n\nGoal: ${c.goal}\n\n| | Subject line | Preview text |\n|---|---|---|\n${c.pairs.map((p, i) => `| ${i + 1} | ${p.subject} | ${p.preheader} |`).join('\n')}`).join('\n\n')}\n`);

// The builder is one self-contained file: the same engine and campaigns, inlined.
const src = (p) => readFileSync(at(p), 'utf8'), plain = (s) => s.replace(/^import .*$/gm, '').replace(/^export /gm, '');
const js = (o) => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ');
const thumbs = {};
for (const k of JSON.parse(src('src/builder/previews.json')).keys) thumbs[k] = `data:image/jpeg;base64,${readFileSync(at(`assets/previews/${k}.jpg`)).toString('base64')}`;
thumbs.crest = `data:image/png;base64,${readFileSync(at('assets/images/crest.png')).toString('base64')}`; // hosted previews can't load images from other sites
const parts = { CSS: src('src/builder/builder.css'), CODE: [src('src/brand.mjs'), src('src/engine.mjs'), src('src/campaigns.mjs')].map(plain).join('\n').replace(/<\/script/g, '<\\/script').replace(/<!--/g, '\\x3C!--'), DATA: `const CALENDAR = ${js(JSON.parse(src('src/events.json')))};\nconst THUMBS = ${js(thumbs)};\nconst SETTINGS = ${js(settings)};`, APP: src('src/builder/builder.js') };
put('builder/index.html', src('src/builder/builder.html').replace(/\/\*(CSS|CODE|DATA|APP)\*\//g, (_, k) => parts[k]));
console.log(`Built ${CAMPAIGNS.length} campaigns for ${Object.keys(PLATFORMS).length} platforms, plus the builder.`);
