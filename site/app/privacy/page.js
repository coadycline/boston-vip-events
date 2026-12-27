import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const metadata = { title: 'Privacy Policy' };
const html = readFileSync(join(process.cwd(), 'content/privacy.html'), 'utf8');
export default function Page() { return <section className="wrap page prose" dangerouslySetInnerHTML={{ __html: html }} />; }
