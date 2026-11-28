// fruitfulbeginnings-forms
// POST /api/fruitfulbeginnings/submit   form_type=acquainted | hello
// GET  /api/fruitfulbeginnings/status   { ready } without revealing LAURA_EMAIL
//
// Mail uses the Cloudflare Email Sending binding, same shape as the
// Prosser Horse Hotel workers: env.EMAIL.send, from rooms@statecraft.systems,
// replyTo as a plain string. The recipient is the LAURA_EMAIL secret.
// Until that secret is set, nothing is stored and nothing is sent.
//
// Licensing is pending. Mail must not say the home is licensed or that
// families can already receive help paying.

const ALLOWED = [
  /^https:\/\/statecraft\.systems$/,
  /^https:\/\/www\.statecraft\.systems$/,
  /^https:\/\/statecraft-systems\.pages\.dev$/,
  /^https:\/\/[a-z0-9-]+\.statecraft-systems\.pages\.dev$/,
  /^http:\/\/localhost(?::\d+)?$/,
  /^http:\/\/127\.0\.0\.1(?::\d+)?$/,
];

const SETUP_MESSAGE = 'Thank you. This could not be sent just yet. Please try again soon.';
const FROM_NAME = 'Fruitful Beginnings';
const DEFAULT_FROM = 'rooms@statecraft.systems';
const MAX_BODY = 100_000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const STATUS_LINE = 'Washington State childcare licensing is pending. Financial assistance for eligible families is pending provider approval.';

const LABELS = {
  parent_name: "Parent or guardian's name",
  name: 'Your name',
  email: 'Email address',
  phone: 'Phone number',
  child_name: "Child's first name",
  child_age: "Child's age",
  potty_status: 'Potty-training status',
  start_date: 'Desired start date',
  visit_time: 'Preferred time to visit',
  days_hours: 'Days and hours of childcare needed',
  assistance: 'Interest in childcare financial assistance',
  comments: 'Additional questions or comments',
  topic: 'How can we help?',
  message: 'Your message',
};

const ENUMS = {
  child_age: {
    '3': '3',
    '4': '4',
    '5': '5',
    other: 'Other',
  },
  potty_status: {
    'potty-trained': 'Potty-trained',
    'in-progress': 'In progress',
    discuss: 'Prefer to discuss',
  },
  assistance: {
    yes: 'Yes',
    no: 'No',
    'learn-more': "I'd like to learn more",
  },
  topic: {
    general: 'General inquiry',
    enrollment: 'Enrollment and availability',
    assistance: 'Financial assistance',
    visit: 'Arrange a visit',
  },
};

const FORMS = {
  acquainted: {
    required: ['parent_name', 'email', 'phone', 'child_name', 'child_age', 'potty_status', 'start_date', 'visit_time', 'days_hours', 'assistance'],
    optional: ['comments'],
  },
  hello: {
    required: ['name', 'email', 'topic', 'message'],
    optional: ['phone'],
  },
};

const LIMITS = {
  parent_name: 120,
  name: 120,
  email: 200,
  phone: 40,
  child_name: 120,
  child_age: 12,
  potty_status: 20,
  start_date: 10,
  visit_time: 160,
  days_hours: 300,
  assistance: 20,
  comments: 2000,
  topic: 20,
  message: 2000,
};

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

const log = (event, extra = {}) => {
  console.log(JSON.stringify({ worker: 'fruitfulbeginnings-forms', event, ...extra }));
};

const cors = (origin) => ({
  'Access-Control-Allow-Origin': origin && ALLOWED.some((r) => r.test(origin)) ? origin : 'https://statecraft.systems',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type, accept',
  Vary: 'Origin',
});

const wantsHtml = (req) => {
  const accept = req.headers.get('accept') || '';
  return accept.includes('text/html') && !accept.includes('application/json');
};

function respond(req, origin, body, status) {
  const headers = {
    'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex, nofollow',
    ...cors(origin),
  };
  if (wantsHtml(req)) {
    const title = body.setup ? 'Not sent yet' : (body.ok ? 'Message received' : 'Not sent');
    headers['Content-Type'] = 'text/html; charset=utf-8';
    const page = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${esc(title)}</title></head><body style="font-family:Georgia,serif;background:#f4efe4;color:#241c16;margin:0;padding:3rem 1.25rem"><main style="max-width:36rem;margin:auto"><h1>${esc(title)}</h1><p>${esc(body.message || '')}</p><p><a href="/fruitfulbeginnings/">Back</a></p></main></body></html>`;
    return new Response(page, { status, headers });
  }
  headers['Content-Type'] = 'application/json; charset=utf-8';
  return new Response(JSON.stringify(body), { status, headers });
}

function lauraEmail(env) {
  const raw = String(env?.LAURA_EMAIL || '').trim();
  return EMAIL_RE.test(raw) && !/[\r\n]/.test(raw) ? raw : '';
}

function fromEmail(env) {
  const raw = String(env?.NOTIFY_FROM || DEFAULT_FROM).trim();
  const addr = raw.match(/<([^>]+)>/)?.[1]?.trim() || raw;
  return EMAIL_RE.test(addr) ? addr : DEFAULT_FROM;
}

function clean(value, max) {
  return String(value ?? '').replace(/\u0000/g, '').replace(/\r\n/g, '\n').trim().slice(0, max);
}

async function readFields(req) {
  const claimed = Number(req.headers.get('content-length') || 0);
  if (Number.isFinite(claimed) && claimed > MAX_BODY) return { error: 'too-large' };
  const ct = req.headers.get('content-type') || '';
  try {
    if (ct.includes('multipart/form-data')) {
      const fd = await req.formData();
      const fields = {};
      for (const [key, value] of fd.entries()) {
        if (typeof value !== 'string') continue;
        fields[key] = fields[key] ? `${fields[key]}, ${value}` : value;
      }
      return { fields };
    }
    const text = await req.text();
    if (text.length > MAX_BODY) return { error: 'too-large' };
    if (ct.includes('application/json')) {
      const data = JSON.parse(text || '{}');
      if (!data || typeof data !== 'object' || Array.isArray(data)) return { error: 'bad' };
      const fields = {};
      for (const [key, value] of Object.entries(data)) {
        if (typeof value === 'string') fields[key] = value;
        else if (Array.isArray(value)) fields[key] = value.filter((item) => typeof item === 'string').join(', ');
      }
      return { fields };
    }
    const fields = {};
    for (const [key, value] of new URLSearchParams(text).entries()) {
      fields[key] = fields[key] ? `${fields[key]}, ${value}` : value;
    }
    return { fields };
  } catch {
    return { error: 'bad' };
  }
}

function validate(fields) {
  const form = FORMS[fields.form_type] ? fields.form_type : '';
  const problems = [];
  if (!form) problems.push('which note this is');
  const spec = FORMS[form] || { required: [], optional: [] };
  const values = { form_type: form };
  for (const key of [...spec.required, ...spec.optional]) {
    values[key] = clean(fields[key], LIMITS[key] || 500);
  }
  for (const key of spec.required) {
    if (!values[key]) problems.push(LABELS[key]);
  }
  if (values.email && !EMAIL_RE.test(values.email)) problems.push('a valid email');
  if (values.phone) {
    const digits = values.phone.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) problems.push('a phone number');
  }
  if (values.start_date && !DATE_RE.test(values.start_date)) problems.push('a desired start date');
  for (const key of Object.keys(ENUMS)) {
    if (values[key] && !ENUMS[key][values[key]]) problems.push(LABELS[key]);
  }
  return { form, values, problems };
}

function display(key, value) {
  if (ENUMS[key]) return ENUMS[key][value] || value;
  return value;
}

function mailFor(form, values, id, at) {
  const spec = FORMS[form];
  const rows = [...spec.required, ...spec.optional]
    .filter((key) => values[key])
    .map((key) => [LABELS[key], display(key, values[key])]);
  const who = values.parent_name || values.name || 'Someone';
  const subject = `Fruitful Beginnings ${form}: ${who}`.replace(/[\r\n]/g, ' ').slice(0, 150);
  const text = [
    `New ${form} for Fruitful Beginnings Childcare.`,
    `From: ${who}`,
    `Reference: ${id}`,
    `Received: ${at}`,
    '',
    ...rows.map(([label, value]) => `${label}:\n${value}`),
    '',
    STATUS_LINE,
  ].join('\n');
  const html = `<p>New <b>${esc(form)}</b> for Fruitful Beginnings Childcare.</p><p>From: ${esc(who)}<br>Reference: ${esc(id)}<br>Received: ${esc(at)}</p><table style="border-collapse:collapse">${rows.map(([label, value]) => `<tr><td style="padding:6px 12px 6px 0;vertical-align:top;color:#555"><b>${esc(label)}</b></td><td style="padding:6px 0;white-space:pre-wrap">${esc(value)}</td></tr>`).join('')}</table><p>${esc(STATUS_LINE)}</p>`;
  return { subject, text, html, replyTo: EMAIL_RE.test(values.email) ? values.email : '' };
}

async function submit(req, env, origin) {
  const parsed = await readFields(req);
  if (parsed.error === 'too-large') return respond(req, origin, { ok: false, message: 'That is too long to send. Please shorten it and try again.' }, 413);
  if (parsed.error) return respond(req, origin, { ok: false, message: 'This did not send. Please try again.' }, 400);

  if (clean(parsed.fields.website, 500)) {
    log('honeypot');
    return respond(req, origin, { ok: true, message: 'Thank you.' }, 200);
  }

  const { form, values, problems } = validate(parsed.fields);
  if (problems.length) {
    return respond(req, origin, { ok: false, message: `Please check: ${[...new Set(problems)].join(', ')}.` }, 400);
  }

  const to = lauraEmail(env);
  const canSend = to && env?.EMAIL && typeof env.EMAIL.send === 'function';
  if (!canSend) {
    log('setup', { form, hasRecipient: Boolean(to), hasBinding: Boolean(env?.EMAIL) });
    return respond(req, origin, { ok: false, setup: true, message: SETUP_MESSAGE }, 200);
  }

  const at = new Date().toISOString();
  const id = crypto.randomUUID();
  const mail = mailFor(form, values, id, at);
  const message = {
    from: { email: fromEmail(env), name: FROM_NAME },
    to: [to],
    subject: mail.subject,
    text: mail.text,
    html: mail.html,
  };
  if (mail.replyTo) message.replyTo = mail.replyTo;

  try {
    const result = await env.EMAIL.send(message);
    log('sent', { form, id, messageId: result?.messageId || '' });
    return respond(req, origin, {
      ok: true,
      id,
      message: 'Thank you. Laura will be in touch soon.',
    }, 201);
  } catch (error) {
    console.error(JSON.stringify({
      worker: 'fruitfulbeginnings-forms',
      event: 'send-failed',
      form,
      id,
      code: error?.code || '',
      message: error?.message || String(error),
    }));
    return respond(req, origin, {
      ok: false,
      message: 'This did not send. Please try again.',
    }, 502);
  }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const origin = req.headers.get('origin');
    const path = url.pathname.replace(/\/+$/, '');

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
    if (origin && !ALLOWED.some((rule) => rule.test(origin))) {
      return respond(req, origin, { ok: false, message: 'This note could not be accepted from that address.' }, 403);
    }

    if (path === '/api/fruitfulbeginnings/status' && req.method === 'GET') {
      const ready = Boolean(lauraEmail(env) && env?.EMAIL && typeof env.EMAIL.send === 'function');
      return respond(req, origin, {
        ok: true,
        ready,
        message: ready ? 'Ready.' : SETUP_MESSAGE,
      }, 200);
    }

    if (path === '/api/fruitfulbeginnings/submit' && req.method === 'POST') return submit(req, env, origin);

    if (path === '/api/fruitfulbeginnings/status' || path === '/api/fruitfulbeginnings/submit') {
      return respond(req, origin, { ok: false, message: 'That action is not available.' }, 405);
    }

    return respond(req, origin, { ok: false, message: 'Not found.' }, 404);
  },
};
