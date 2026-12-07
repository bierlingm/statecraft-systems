import assert from 'node:assert/strict';
import test from 'node:test';
import worker from './index.js';

const visitMinimal = {
  form_type: 'visit',
  parent_name: 'Maria Garcia',
  email: 'maria@example.com',
  topic: 'general',
  message: 'When do you expect licensing to finish?',
};

const visitFull = {
  form_type: 'visit',
  parent_name: 'Alex <Parent>',
  email: 'alex@example.com',
  phone: '509-555-0199',
  topic: 'visit',
  message: 'Looking forward to meeting Laura & seeing the yard.',
  child_name: 'Sam',
  child_age: '4',
  potty_status: 'potty-trained',
  start_timeframe: 'Spring 2027',
  days_hours: 'Mon-Fri, 7:30 AM to 4:30 PM',
  visit_time: 'Tuesday afternoon',
  assistance: 'learn-more',
};

const acquainted = {
  form_type: 'acquainted',
  parent_name: 'Alex Parent',
  email: 'alex@example.com',
  phone: '555-010-0199',
  child_name: 'Sam',
  child_age: '4',
  potty_status: 'potty-trained',
  start_date: '2027-01-04',
  visit_time: 'A Tuesday afternoon',
  days_hours: 'Monday to Friday, 7:30 to 4:30',
  assistance: 'learn-more',
  comments: 'Hello & welcome <there>',
};

const hello = {
  form_type: 'hello',
  name: 'Alex Parent',
  email: 'alex@example.com',
  topic: 'visit',
  message: 'We would like to come see the home.',
};

function request(path, { method = 'GET', body, headers = {}, origin = 'https://statecraft.systems' } = {}) {
  return new Request(`https://statecraft.systems${path}`, {
    method,
    headers: {
      accept: 'application/json',
      origin,
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}

test('status stays unready until LAURA_EMAIL and the email binding exist', async () => {
  const res = await worker.fetch(request('/api/fruitfulbeginnings/status'), {});
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.ready, false);
  assert.match(body.message, /not sent yet/i);
  assert.equal(JSON.stringify(body).includes('example.com'), false);
});

test('a real submission is not sent when LAURA_EMAIL is unset', async () => {
  const sent = [];
  const env = { EMAIL: { async send(message) { sent.push(message); } } };
  const res = await worker.fetch(request('/api/fruitfulbeginnings/submit', { method: 'POST', body: visitFull }), env);
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.ok, false);
  assert.equal(body.setup, true);
  assert.equal(sent.length, 0);
});

test('honeypot submissions look successful and are not mailed', async () => {
  const sent = [];
  const env = {
    LAURA_EMAIL: 'laura@example.com',
    EMAIL: { async send(message) { sent.push(message); } },
  };
  const res = await worker.fetch(request('/api/fruitfulbeginnings/submit', {
    method: 'POST',
    body: { ...visitFull, website: 'https://spam.example' },
  }), env);
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.ok, true);
  assert.equal(sent.length, 0);
});

test('unified visit form accepts a minimal question without optional child fields', async () => {
  const sent = [];
  const env = {
    LAURA_EMAIL: 'laura@example.com',
    EMAIL: { async send(message) { sent.push(message); return { messageId: 'msg-min' }; } },
  };
  const res = await worker.fetch(request('/api/fruitfulbeginnings/submit', { method: 'POST', body: visitMinimal }), env);
  const body = await res.json();
  assert.equal(res.status, 201);
  assert.equal(body.ok, true);
  assert.equal(sent.length, 1);
  assert.match(sent[0].subject, /Quick question.*Maria Garcia/);
  assert.equal(sent[0].text.includes("Child's first name"), false);
  assert.match(sent[0].text, /licensing is pending/i);
});

test('text-first visit form accepts phone-only notes, records preferred_contact and multiple topics, and rejects missing contact info', async () => {
  const sent = [];
  const env = {
    LAURA_EMAIL: 'laura@example.com',
    EMAIL: { async send(message) { sent.push(message); return { messageId: 'msg-sms' }; } },
  };
  const phoneOnly = {
    form_type: 'visit',
    parent_name: 'Hannah Brooks',
    preferred_contact: 'text',
    phone: '(509) 555-0148',
    topics: ['pre_opening_list', 'assistance'],
    message: 'Text is easiest while I am at work.',
  };
  const res = await worker.fetch(request('/api/fruitfulbeginnings/submit', { method: 'POST', body: phoneOnly }), env);
  const body = await res.json();
  assert.equal(res.status, 201);
  assert.equal(body.ok, true);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].replyTo, undefined);
  assert.match(sent[0].subject, /Join the opening list.*Hannah Brooks/);
  assert.match(sent[0].text, /Preferred way to reply:\nText message/);
  assert.match(sent[0].text, /Join the opening list, WCCC & tuition questions/);
  assert.match(sent[0].text, /WCCC.*planned after licensing/i);

  const neither = await worker.fetch(request('/api/fruitfulbeginnings/submit', {
    method: 'POST',
    body: { form_type: 'visit', parent_name: 'No Contact', topic: 'pre_opening_list' },
  }), env);
  const neitherBody = await neither.json();
  assert.equal(neither.status, 400);
  assert.match(neitherBody.message, /phone number or an email/i);
});

test('unified visit form mails all details, escapes HTML, backs up to KV, and makes no license claim', async () => {
  const sent = [];
  const stored = [];
  const env = {
    LAURA_EMAIL: '  laura@example.com  ',
    NOTIFY_FROM: 'rooms@statecraft.systems',
    SUBMISSIONS: { async put(key, value, opts) { stored.push({ key, value, opts }); } },
    EMAIL: { async send(message) { sent.push(message); return { messageId: 'msg-full' }; } },
  };
  const res = await worker.fetch(request('/api/fruitfulbeginnings/submit', { method: 'POST', body: visitFull }), env);
  const body = await res.json();
  assert.equal(res.status, 201);
  assert.equal(body.ok, true);
  assert.equal(stored.length, 1);
  assert.equal(sent.length, 1);
  assert.deepEqual(sent[0].to, ['laura@example.com']);
  assert.equal(sent[0].replyTo, 'alex@example.com');
  assert.match(sent[0].subject, /Arrange a visit once ready.*Alex <Parent>/);
  assert.match(sent[0].html, /Alex &lt;Parent&gt;/);
  assert.equal(sent[0].html.includes('<Parent>'), false);
  assert.match(sent[0].text, /Spring 2027/);
  assert.match(sent[0].text, /I'd like to learn more/);
  assert.match(sent[0].text, /licensing is pending/i);
  assert.equal(/licensed and DCYF approved/i.test(sent[0].text + sent[0].html), false);
});

test('KV backup preserves the submission even if email sending throws', async () => {
  const stored = [];
  const env = {
    LAURA_EMAIL: 'laura@example.com',
    SUBMISSIONS: { async put(key, value) { stored.push({ key, value }); } },
    EMAIL: { async send() { throw new Error('mailbox unavailable'); } },
  };
  const res = await worker.fetch(request('/api/fruitfulbeginnings/submit', { method: 'POST', body: visitMinimal }), env);
  const body = await res.json();
  assert.equal(res.status, 502);
  assert.equal(body.ok, false);
  assert.equal(stored.length, 1);
  assert.match(stored[0].value, /Maria Garcia/);
});

test('ALLOWED_ORIGINS allows Laura custom domain while blocking unknown origins', async () => {
  const env = {
    LAURA_EMAIL: 'laura@example.com',
    ALLOWED_ORIGINS: 'https://fruitfulbeginningschildcare.com, https://www.fruitfulbeginningschildcare.com',
    EMAIL: { async send() { return { messageId: 'msg-dom' }; } },
  };
  const ok = await worker.fetch(request('/api/fruitfulbeginnings/submit', {
    method: 'POST',
    body: visitMinimal,
    origin: 'https://fruitfulbeginningschildcare.com',
  }), env);
  assert.equal(ok.status, 201);
  assert.equal(ok.headers.get('access-control-allow-origin'), 'https://fruitfulbeginningschildcare.com');

  const blocked = await worker.fetch(request('/api/fruitfulbeginnings/submit', {
    method: 'POST',
    body: visitMinimal,
    origin: 'https://evil.example',
  }), env);
  assert.equal(blocked.status, 403);
});

test('legacy acquainted and hello form payloads still validate and deliver', async () => {
  const sent = [];
  const env = {
    LAURA_EMAIL: 'laura@example.com',
    EMAIL: { async send(message) { sent.push(message); return { messageId: 'msg-leg' }; } },
  };
  const r1 = await worker.fetch(request('/api/fruitfulbeginnings/submit', { method: 'POST', body: acquainted }), env);
  const r2 = await worker.fetch(request('/api/fruitfulbeginnings/submit', { method: 'POST', body: hello }), env);
  assert.equal(r1.status, 201);
  assert.equal(r2.status, 201);
  assert.equal(sent.length, 2);

  const badAge = await worker.fetch(request('/api/fruitfulbeginnings/submit', {
    method: 'POST',
    body: { ...visitFull, child_age: '2' },
  }), env);
  assert.equal(badAge.status, 400);
});

test('a browser form post without JavaScript gets an HTML page', async () => {
  const res = await worker.fetch(request('/api/fruitfulbeginnings/submit', {
    method: 'POST',
    body: visitMinimal,
    headers: { accept: 'text/html' },
  }), {});
  const html = await res.text();
  assert.match(res.headers.get('content-type'), /text\/html/);
  assert.match(html, /noindex/);
  assert.match(html, /not sent yet/i);
  assert.match(html, /Back to Fruitful Beginnings/);
});
