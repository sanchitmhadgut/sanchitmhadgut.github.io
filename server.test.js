import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from './server.js';

const valid = { name: 'Test Visitor', email: 'visitor@example.com', message: 'A project enquiry for the portfolio.', website: '' };
async function setup(t, options = {}) {
  const server = createServer(options);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  return { base, post: (data, origin = 'http://localhost:3000') => fetch(`${base}/api/contact`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify(data) }) };
}
test('valid submission sets a fixed recipient and visitor reply-to', async t => {
  let payload;
  const { post } = await setup(t, { env: { RESEND_API_KEY: 'test-only', CONTACT_FROM: 'portfolio@example.com', CONTACT_TO: 'owner@example.com' }, send: async (url, options) => {
    assert.equal(url, 'https://api.resend.com/emails');
    payload = JSON.parse(options.body);
    return Response.json({ id: 'test-message-id' });
  } });
  const response = await post({ ...valid, to: 'attacker@example.com' });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
  assert.deepEqual(payload.to, ['owner@example.com']);
  assert.equal(payload.reply_to, valid.email);
  assert.ok(payload.text.includes(valid.message));
});
test('invalid input, blocked origins, and honeypots never send email', async t => {
  const { post } = await setup(t, { send: () => { throw new Error('Should not send'); } });
  assert.equal((await post({ ...valid, email: 'invalid' })).status, 400);
  assert.equal((await post(null)).status, 400);
  assert.equal((await post(valid, 'https://untrusted.example')).status, 403);
  assert.equal((await post({ ...valid, website: 'spam' })).status, 200);
});
test('recipient defaults to Sanchit inbox when CONTACT_TO is not configured', async t => {
  let recipient;
  const { post } = await setup(t, {
    env: { RESEND_API_KEY: 'test-only', CONTACT_FROM: 'portfolio@example.com' },
    send: async (_, options) => {
      recipient = JSON.parse(options.body).to;
      return Response.json({ id: 'test-default-recipient' });
    }
  });
  assert.equal((await post(valid)).status, 200);
  assert.deepEqual(recipient, ['sanchitmhadgut11@gmail.com']);
});
test('missing configuration and upstream failure do not report success', async t => {
  const unconfigured = await setup(t, { env: {} });
  assert.equal((await unconfigured.post(valid)).status, 503);
  const failed = await setup(t, { env: { RESEND_API_KEY: 'test', CONTACT_FROM: 'sender@example.com', CONTACT_TO: 'owner@example.com' }, send: async () => Response.json({ error: 'failure' }, { status: 500 }) });
  assert.equal((await failed.post(valid)).status, 502);
});
test('rate limit and request size are enforced', async t => {
  const { post } = await setup(t);
  for (let i = 0; i < 5; i++) await post({ ...valid, website: 'spam' });
  assert.equal((await post(valid)).status, 429);
  const separate = await setup(t);
  assert.equal((await separate.post({ ...valid, message: 'x'.repeat(17000) })).status, 413);
});
test('serves public assets, CORS preflight, and refuses private files', async t => {
  const { base } = await setup(t);
  for (const path of ['/', '/assets/style.css', '/assets/app.js']) assert.equal((await fetch(base + path)).status, 200);
  for (const path of ['/.env', '/server.js', '/.git/config', '/assets/../package.json']) assert.equal((await fetch(base + path)).status, 404);
  const preflight = await fetch(base + '/api/contact', { method: 'OPTIONS', headers: { Origin: 'https://sanchitmhadgut.github.io' } });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('Access-Control-Allow-Origin'), 'https://sanchitmhadgut.github.io');
});
