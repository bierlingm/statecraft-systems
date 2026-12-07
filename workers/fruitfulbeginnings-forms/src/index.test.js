import assert from 'node:assert/strict';
import test from 'node:test';
import worker from './index.js';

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
  assert.match(body.message, /could not be sent just yet/i);
  assert.equal(JSON.stringify(body).includes('example.com'), false);
});

test('a real submission is not sent when LAURA_EMAIL is unset', async () => {
  const sent = [];
  const env = { EMAIL: { async send(message) { sent.push(message); } } };
  const res = await worker.fetch(request('/api/fruitfulbeginnings/submit', { method: 'POST', body: acquainted }), env);
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.ok, false);
  assert.equal(body.setup, true);
  assert.match(body.message, /could not be sent just yet/i);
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
    body: { ...acquainted, website: 'https://spam.example' },
  }), env);
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.ok, true);
  assert.equal(sent.length, 0);
});

test('a complete acquainted note is mailed with a string replyTo and no license claim', async () => {
  const sent = [];
  const env = {
    LAURA_EMAIL: '  laura@example.com  ',
    NOTIFY_FROM: 'rooms@statecraft.systems',
    EMAIL: { async send(message) { sent.push(message); return { messageId: 'msg-1' }; } },
  };
  const res = await worker.fetch(request('/api/fruitfulbeginnings/submit', {
    method: 'POST',
    body: { ...acquainted, parent_name: 'Alex <Parent>' },
  }), env);
  const body = await res.json();
  assert.equal(res.status, 201);
  assert.equal(body.ok, true);
  assert.equal(sent.length, 1);
  assert.deepEqual(sent[0].to, ['laura@example.com']);
  assert.equal(sent[0].replyTo, 'alex@example.com');
  assert.equal(typeof sent[0].replyTo, 'string');
  assert.deepEqual(sent[0].from, { email: 'rooms@statecraft.systems', name: 'Fruitful Beginnings' });
  assert.match(sent[0].subject, /acquainted: Alex <Parent>/);
  assert.match(sent[0].html, /Alex &lt;Parent&gt;/);
  assert.equal(sent[0].html.includes('<Parent>'), false);
  assert.match(sent[0].text, /Hello & welcome <there>/);
  assert.match(sent[0].text, /I'd like to learn more/);
  assert.match(sent[0].text, /Potty-trained/);
  assert.match(sent[0].text, /licensing is pending/i);
  assert.equal(/licensed and DCYF approved/i.test(sent[0].text + sent[0].html), false);
});

test('a hello note does not require a phone, and a missing message is refused', async () => {
  const env = {
    LAURA_EMAIL: 'laura@example.com',
    EMAIL: { async send() { return { messageId: 'msg-2' }; } },
  };
  const missing = await worker.fetch(request('/api/fruitfulbeginnings/submit', {
    method: 'POST',
    body: { ...hello, message: '' },
  }), env);
  const missingBody = await missing.json();
  assert.equal(missing.status, 400);
  assert.match(missingBody.message, /Your message/);

  const sent = [];
  env.EMAIL = { async send(message) { sent.push(message); return { messageId: 'msg-3' }; } };
  const ok = await worker.fetch(request('/api/fruitfulbeginnings/submit', { method: 'POST', body: hello }), env);
  assert.equal(ok.status, 201);
  assert.match(sent[0].subject, /^Fruitful Beginnings hello:/);
  assert.match(sent[0].text, /Arrange a visit/);
  assert.equal(sent[0].text.includes('Phone number:'), false);
});

test('an acquainted note requires the family fields and rejects an unknown age', async () => {
  const env = {
    LAURA_EMAIL: 'laura@example.com',
    EMAIL: { async send() { return { messageId: 'msg-4' }; } },
  };
  const missing = await worker.fetch(request('/api/fruitfulbeginnings/submit', {
    method: 'POST',
    body: { form_type: 'acquainted', parent_name: 'Alex', email: 'alex@example.com' },
  }), env);
  const missingBody = await missing.json();
  assert.equal(missing.status, 400);
  assert.match(missingBody.message, /Child's first name/);
  assert.match(missingBody.message, /Potty-training status/);

  const badAge = await worker.fetch(request('/api/fruitfulbeginnings/submit', {
    method: 'POST',
    body: { ...acquainted, child_age: '2' },
  }), env);
  const badBody = await badAge.json();
  assert.equal(badAge.status, 400);
  assert.match(badBody.message, /Child's age/);
});

test('other origins are refused and a failed send is not reported as delivered', async () => {
  const forbidden = await worker.fetch(request('/api/fruitfulbeginnings/submit', {
    method: 'POST',
    body: hello,
    origin: 'https://example.com',
  }), { LAURA_EMAIL: 'laura@example.com', EMAIL: { async send() {} } });
  assert.equal(forbidden.status, 403);

  const failed = await worker.fetch(request('/api/fruitfulbeginnings/submit', { method: 'POST', body: hello }), {
    LAURA_EMAIL: 'laura@example.com',
    EMAIL: { async send() { throw Object.assign(new Error('mailbox unavailable'), { code: 'send_failed' }); } },
  });
  const body = await failed.json();
  assert.equal(failed.status, 502);
  assert.equal(body.ok, false);
  assert.match(body.message, /did not send/i);
});

test('a browser form post without JavaScript gets an HTML page', async () => {
  const res = await worker.fetch(request('/api/fruitfulbeginnings/submit', {
    method: 'POST',
    body: hello,
    headers: { accept: 'text/html' },
  }), {});
  const html = await res.text();
  assert.match(res.headers.get('content-type'), /text\/html/);
  assert.match(html, /noindex/);
  assert.match(html, /could not be sent just yet/);
  assert.match(html, />Back</);
});
