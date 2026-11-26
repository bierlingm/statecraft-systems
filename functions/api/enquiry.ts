/**
 * The "Work with us" form on the home and contact pages.
 *
 *   POST /api/enquiry  (a plain form post: now, want, who, reply)
 *     -> 303 /contact/sent/      when the mail was accepted
 *     -> 303 /contact/not-sent/  when something was missing or the send failed
 *        (?r=config: the mail variables are not set; ?r=send<status>: the mail API refused it)
 *
 * Sends one email to Moritz over the Cloudflare Email Sending REST API, with the same
 * token the project rooms use (see lib/room.ts). Nothing is stored. A filled honeypot
 * field gets the "sent" page and no mail.
 */
interface EnquiryEnv {
  CF_EMAIL_TOKEN?: string;
  CF_ACCOUNT_ID?: string;
  /** Where enquiries go. Defaults to the public contact address. */
  ENQUIRY_TO?: string;
}

const clean = (v: unknown, max: number) => String(v ?? '').replace(/\r/g, '').trim().slice(0, max);
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const go = (req: Request, path: string) => Response.redirect(new URL(path, req.url).href, 303);

export const onRequestPost: PagesFunction<EnquiryEnv> = async ({ request, env }) => {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return go(request, '/contact/not-sent/');
  }
  if (clean(form.get('website'), 200)) return go(request, '/contact/sent/');

  const now = clean(form.get('now'), 4000);
  const want = clean(form.get('want'), 4000);
  const who = clean(form.get('who'), 400);
  const reply = clean(form.get('reply'), 200).replace(/\s/g, '');
  if (!now || !want || !/^[^@<>"']+@[^@<>"']+\.[^@<>"']+$/.test(reply)) return go(request, '/contact/not-sent/');

  if (!env.CF_EMAIL_TOKEN || !env.CF_ACCOUNT_ID) {
    console.error('[enquiry] mail is not configured');
    return go(request, '/contact/not-sent/?r=config');
  }

  const parts: [string, string][] = [
    ['What happens now?', now],
    ['What should happen instead?', want],
    ['Who carries it today?', who || '(left empty)'],
    ['Reply to', reply],
  ];
  const body = {
    from: 'Statecraft Systems <rooms@notifications.statecraft.systems>',
    to: env.ENQUIRY_TO || 'm@statecraft.systems',
    subject: `Work with us: ${reply}`,
    text: parts.map(([k, v]) => `${k}\n${v}`).join('\n\n'),
    html: parts.map(([k, v]) => `<p><b>${esc(k)}</b><br>${esc(v).replace(/\n/g, '<br>')}</p>`).join('')
      + `<p><a href="mailto:${esc(reply)}">Reply to ${esc(reply)}</a></p>`,
  };
  try {
    const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${env.CF_ACCOUNT_ID}/email/sending/send`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.CF_EMAIL_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!r.ok) {
      console.error('[enquiry] send failed', r.status, (await r.text()).slice(0, 300));
      return go(request, `/contact/not-sent/?r=send${r.status}`);
    }
  } catch (e) {
    console.error('[enquiry] send threw', e);
    return go(request, '/contact/not-sent/?r=net');
  }
  return go(request, '/contact/sent/');
};
