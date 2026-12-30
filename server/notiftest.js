'use strict';

// Exercise the real payload builder without opening sockets or contacting a provider.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const dns = require('node:dns');
const webPush = require('web-push');
const { createNotifications } = require('./notifications');

const fake = {
  WHATSAPP_ENABLED: 'true', WHATSAPP_NO_BILLING: 'true',
  WHATSAPP_APP_SECRET: 'mock-secret-test-only', WHATSAPP_VERIFY_TOKEN: 'mock-verify-test-only',
  WHATSAPP_ACCESS_TOKEN: 'mock-access-test-only', WHATSAPP_ACCOUNT_ID: '12345678901234',
  WHATSAPP_PHONE_ID: '12345678901235', WHATSAPP_RECIPIENT: '15555550121'
};
const { publicKey, privateKey } = webPush.generateVAPIDKeys();
const presentation = {
  VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey,
  VAPID_SUBJECT: 'https://vr-7-tech.github.io/childmate/'
};
const sub = {
  endpoint: 'https://fcm.googleapis.com/fcm/send/device:mock-token',
  keys: { p256dh: webPush.generateVAPIDKeys().publicKey, auth: crypto.randomBytes(16).toString('base64url') }
};
const event = { kind: 'visit', created: new Date().toISOString(), name: 'PII-NEVER-SEND', phone: '55555555' };
const routes = '/api/whatsapp';

function harness(config = fake) {
  const env = { ...config };
  const h = {
    state: {}, pushes: [], deleted: [], calls: [], time: 1800000000000,
    info: {
      id: fake.WHATSAPP_ACCOUNT_ID, service_pricing_policy_info: { policy: 'PAID_EXEMPT' },
      phone_numbers: { data: [{ id: fake.WHATSAPP_PHONE_ID }] }
    }
  };
  const alerts = createNotifications({
    getState: async () => h.state,
    setState: async obj => { if (h.storageError) throw Error('storage'); h.state = obj; },
    remove: async id => h.deleted.push(id)
  }, {
    now: () => h.time, env,
    webPush: { sendNotification: async (s, payload, options) => {
      h.pushes.push({ s, payload, options, request: webPush.generateRequestDetails(s, payload, options) });
      if (h.pushError) throw { statusCode: h.pushError };
    } },
    fetch: async (url, init) => {
      h.calls.push({ url, ...init });
      if (h.fail) throw Error('no connection');
      if (init.method === 'GET') await h.duringCheck?.();
      return { ok: !h.unauthorized, json: async () =>
        init.method === 'GET' ? h.info : { messages: [{ id: 'wamid.mock' }] } };
    }
  });
  let get, post;
  alerts.register({
    get(path, handler) { assert.equal(path, routes); get = handler; },
    post(path, middleware, handler) { assert.equal(path, routes); post = handler; }
  }, { raw(options) { assert.equal(options.inflate, false); } });
  const res = {
    sendStatus: status => status, type: () => res, send: value => value
  };
  h.get = (args = {}) => get({ query: {
    'hub.mode': 'subscribe', 'hub.verify_token': fake.WHATSAPP_VERIFY_TOKEN, 'hub.challenge': '010', ...args
  } }, res);
  h.post = (body, signature) => {
    const data = Buffer.from(typeof body === 'string' ? body : JSON.stringify(body));
    const digest = crypto.createHmac('sha256', fake.WHATSAPP_APP_SECRET).update(data).digest('hex');
    return post({ body: data, get: () => signature ?? 'sha256=' + digest }, res);
  };
  h.message = (text, offset = 0) => ({
    type: 'text', id: 'wamid.test', from: fake.WHATSAPP_RECIPIENT,
    timestamp: String(h.time / 1000 + offset), text: { body: text }
  });
  h.payload = (...messages) => ({
    object: 'whatsapp_business_account', entry: [{ id: fake.WHATSAPP_ACCOUNT_ID, changes: [{
      field: 'messages', value: { messaging_product: 'whatsapp',
        metadata: { phone_number_id: fake.WHATSAPP_PHONE_ID }, messages }
    }] }]
  });
  h.command = (text, offset) => h.post(h.payload(h.message(text, offset)));
  h.alerts = alerts;
  h.status = () => alerts.status(h.state);
  return h;
}

test('default-off configuration and opt-in gates', async () => {
  for (const env of [{}, { ...fake, WHATSAPP_NO_BILLING: '' }, { ...fake, WHATSAPP_APP_SECRET: '' }]) {
    const h = harness(env);
    assert.equal(h.get(), 404);
    assert.equal(await h.command('START'), 404);
    await h.alerts.notify(event, [{ id: 'a', sub }]);
    assert.equal(h.alerts.publicKey, '');
    assert.equal(h.pushes.length + h.calls.length, 0);
  }
  assert.equal(harness({ ...presentation, VAPID_PUBLIC_KEY: sub.keys.p256dh }).alerts.publicKey, '');
});

test('push accepts recognized browser providers, strips extra fields, rejects unsafe destinations', () => {
  const { validate } = harness(presentation).alerts;
  for (const endpoint of [sub.endpoint, 'https://updates.push.services.mozilla.com/wpush/v2/opaque-token==',
    'https://web.push.apple.com/opaque-token', 'https://wns2-am3p.notify.windows.com/w/?token=test%2F']) {
    const value = { ...sub, endpoint };
    assert.deepEqual(validate({ ...value, name: 'PII', keys: { ...sub.keys, extra: true } }), value);
  }
  for (const endpoint of ['http://fcm.googleapis.com/fcm/send/token', 'https://fcm.googleapis.com:8080/fcm/send/token',
    'https://fcm.googleapis.com@example.com/fcm/send/a', 'https://127.0.0.1/fcm/send/a',
    'https://fcm.googleapis.com.evil.test/fcm/send/a', 'https://web.push.apple.com/../test',
    'https://web.push.apple.com/token?redirect=1', 'https://fcm.googleapis.com/a', 'file:///invalid']) {
    assert.throws(() => validate({ ...sub, endpoint }));
  }
  for (const keys of [{}, { ...sub.keys, auth: 'no' }, { ...sub.keys, p256dh: 'A'.repeat(87) }])
    assert.throws(() => validate({ ...sub, keys }));
});

test('real web-push encryption, public DNS filtering and no visitor details', async t => {
  const h = harness(presentation);
  await h.alerts.notify(event, [{ id: 'a', sub }, { id: 'bad', sub: { ...sub, endpoint: 'https://localhost/' } }]);
  assert.equal(h.pushes.length, 1);
  const { payload, request } = h.pushes[0];
  assert.deepEqual(Object.keys(JSON.parse(payload)), ['title', 'body']);
  assert.doesNotMatch(payload, /PII|55555555/);
  assert.equal(request.method, 'POST');
  assert.ok(request.body.length > 0);
  assert.equal(h.alerts.publicKey, publicKey);
  let address = '10.0.0.1';
  t.mock.method(dns, 'lookup', (host, opts, cb) => cb(null, [{ address, family: 4 }]));
  const lookup = () => new Promise((resolve, reject) =>
    request.agent.options.lookup('fcm.googleapis.com', { all: true }, (e, records) => e ? reject(e) : resolve(records)));
  await assert.rejects(lookup(), /No public address/);
  address = '169.254.169.254';
  await assert.rejects(lookup(), /No public address/);
  address = '8.8.8.8';
  assert.deepEqual(await lookup(), [{ address, family: 4 }]);
});

test('only expired subscriptions are pruned', async () => {
  const h = harness(presentation);
  for (h.pushError of [404, 410, 429, 500]) {
    await h.alerts.notify({ kind: 'enquiry' }, [{ id: String(h.pushError), sub }]);
  }
  assert.deepEqual(h.deleted, ['404', '410']);
});

test('webhook verification and filtering by account, sender, number and command', async () => {
  const h = harness();
  assert.equal(h.get(), '010');
  assert.equal(h.get({ 'hub.verify_token': 'wrong' }), 403);
  assert.equal(h.get({ 'hub.challenge': '<script>' }), 403);
  assert.equal(await h.post(h.payload(h.message('START')), 'sha256=not-valid'), 403);
  assert.equal(await h.post('{'), 400);
  const wrong = h.payload(h.message('START'));
  wrong.entry[0].id = '54321';
  await h.post(wrong);
  const number = h.payload(h.message('START'));
  number.entry[0].changes[0].value.metadata.phone_number_id = '54321';
  await h.post(number);
  await h.post(h.payload({ ...h.message('START'), from: '15555550122' },
    h.message('START now'), h.message('START', 1), h.message('START', -86400)));
  await h.alerts.notify(event);
  assert.deepEqual(h.state, {});
  assert.equal(h.calls.length, 0);
});

test('only signed START opens a short service window for a fixed text alert', async () => {
  const h = harness();
  assert.equal(await h.command(' start '), 200);
  await h.alerts.notify(event);
  assert.equal(h.calls.length, 2);
  const [check, post] = h.calls;
  assert.equal(check.method, 'GET');
  assert.match(check.url, /service_pricing_policy_info/);
  assert.equal(post.method, 'POST');
  assert.equal(post.redirect, 'error');
  assert.equal(post.url, 'https://graph.facebook.com/v27.0/' + fake.WHATSAPP_PHONE_ID + '/messages');
  const msg = JSON.parse(post.body);
  assert.equal(msg.type, 'text');
  assert.equal(msg.to, fake.WHATSAPP_RECIPIENT);
  assert.doesNotMatch(post.body, /PII|55555555|template/);
  assert.doesNotMatch(JSON.stringify(h.state), /15555550121|START/);
  h.time += 86400000 - 60000;
  await h.alerts.notify(event);
  assert.equal(h.calls.length, 2);
  assert.match(h.status(), /Expired/);
});

test('STOP wins ties, replays cannot extend permission, recipient changes invalidate consent', async () => {
  const h = harness();
  await h.command('START', -2);
  await h.post(h.payload(h.message('STOP'), h.message('START')));
  await h.command('START', -1);
  await h.command('START');
  await h.alerts.notify(event);
  assert.match(h.status(), /Stopped/);
  assert.equal(h.calls.length, 0);
  h.time += 1000;
  await h.command('START');
  const changed = harness({ ...fake, WHATSAPP_RECIPIENT: '15555550122' });
  changed.state = h.state;
  await changed.alerts.notify(event);
  assert.equal(changed.calls.length, 0);
  h.duringCheck = () => h.command('STOP');
  await h.alerts.notify(event);
  assert.deepEqual(h.calls.map(call => call.method), ['GET']);
});

test('wrong sender, ambiguous or expiring price policy, API and database failures prevent sends', async () => {
  for (const change of [
    h => { h.info.phone_numbers.data = []; },
    h => { h.info.id = '22222222222'; },
    h => { delete h.info.service_pricing_policy_info; },
    h => { h.info.service_pricing_policy_info.policy = 'REGULAR'; },
    h => { h.info.service_pricing_policy_info.end_time = h.time / 1000 + 300; },
    h => { h.info.service_pricing_policy_info.start_time = h.time / 1000 + 300; },
    h => { h.fail = true; }, h => { h.unauthorized = true; },
    async h => { h.storageError = true; assert.equal(await h.command('STOP'), 503); }
  ]) {
    const h = harness({ ...fake, ...presentation });
    await h.command('START', -10);
    await change(h);
    await h.alerts.notify(event, [{ id: 'a', sub }]);
    assert.equal(h.pushes.length, 1);
    assert.ok(h.calls.every(call => call.method === 'GET'));
  }
});
