import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const metadata = { title: 'Use Seats To Suites in Claude or ChatGPT' };
const html = readFileSync(join(process.cwd(), 'content/ai.html'), 'utf8');
export default function Page() { return <section className="wrap page prose" dangerouslySetInnerHTML={{ __html: html }} />; }
