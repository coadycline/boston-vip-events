import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const metadata = { title: 'Terms' };
const html = readFileSync(join(process.cwd(), 'content/terms.html'), 'utf8');
export default function Page() { return <section className="wrap page prose" dangerouslySetInnerHTML={{ __html: html }} />; }
