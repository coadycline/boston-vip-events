export const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export async function post(url, body) {
  let res;
  try { res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); }
  catch { throw new Error('You seem to be offline. Please try again.'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) throw new Error(data.error || 'That didn’t send. Please try again, or text Coady at (617) 467-8925.');
}
// Same attribution string the live site stores with each inquiry.
export function source() {
  try {
    const u = new URL(window.location.href);
    const utm = ['utm_source', 'utm_medium', 'utm_campaign'].map((k) => u.searchParams.get(k)).filter(Boolean).join(' / ');
    const ref = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : '';
    const ua = navigator.userAgent;
    const app = /Instagram/i.test(ua) ? 'instagram' : /FBAN|FBAV/i.test(ua) ? 'facebook' : /musical_ly|TikTok|BytedanceWebview/i.test(ua) ? 'tiktok' : '';
    return [utm, app && `in-app: ${app}`, ref && `ref: ${ref}`].filter(Boolean).join(' · ').slice(0, 280);
  } catch { return ''; }
}
