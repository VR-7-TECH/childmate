'use strict';

// Integration tests use a disposable local database, fictional people and loopback HTTP.
// No hosted database, provider credentials or real push subscriptions are used.
const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { mkdtemp, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { randomBytes, randomUUID, createHash } = require('node:crypto');
const create = require('./app');
const {pgOptions}=require('./db');

test('Neon transfer requires a direct endpoint and certificate verification', () => {
  const url='postgresql://example:only-test@ep-abc-123.ap-southeast-1.aws.neon.tech/neondb'
  const opts=pgOptions(url+'?sslmode=disable&host=somewhere&sslkey=somewhere',true)
  const parsed=new URL(opts.connectionString)
  assert.equal(opts.enableChannelBinding,true)
  assert.equal(parsed.search,'?sslmode=verify-full')
  assert.equal(parsed.hostname,'ep-abc-123.ap-southeast-1.aws.neon.tech')
  assert.throws(()=>pgOptions(url.replace('123.','123-pooler.'),true))
  assert.throws(()=>pgOptions(url.replace('neon.tech','neon.tech.fake.example'),true))
  assert.throws(()=>pgOptions(url.replace('postgresql:','http:'),true))
  assert.throws(()=>pgOptions(url.replace('example:only-test@',''),true))
})

const ORIGIN = 'http://localhost:3000';
const PUBLIC = 'https://school.example';
const setup = randomBytes(32).toString('base64url');
const digest = raw => createHash('sha256').update(raw).digest('hex');
const account = { name: 'Example Admin', username: 'office.test', password: 'Fictional school 24!' };
const day = '2025-04-08';

async function fixture(t) {
  const directory = await mkdtemp(join(tmpdir(), 'childmate-test-'));
  const config = {
    APP_ORIGIN: ORIGIN, PUBLIC_URL: PUBLIC + '/campus/',
    LOCAL_DATABASE: join(directory, 'db'), SETUP_HASH: digest(setup),
    SETUP_UNTIL: new Date(Date.now() + 3600000).toISOString()
  };
  let service, listener, base;
  async function close() {
    if (listener) {
      const stopped = once(listener, 'close');
      listener.close();
      listener.closeAllConnections();
      await stopped;
      listener = null;
    }
    if (service) { await service.close(); service = null; }
  }
  t.after(async () => {
    try { await close(); } finally { await rm(directory, { recursive: true, force: true }); }
  });
  async function start(extra = {}) {
    await close();
    service = await create({ ...config, ...extra });
    listener = service.app.listen(0, '127.0.0.1');
    await once(listener, 'listening');
    base = 'http://127.0.0.1:' + listener.address().port;
  }
  function client() {
    let cookie = '';
    async function request(path, options = {}) {
      const { body, origin = ORIGIN, expected = 200, nonce, type = 'application/json',
        method = body === undefined ? 'GET' : 'POST' } = options;
      const headers = {};
      if (origin) headers.Origin = origin;
      if (body !== undefined) headers['Content-Type'] = type;
      if (cookie) headers.Cookie = cookie;
      if (nonce) headers['X-Request-ID'] = nonce;
      const response = await fetch(base + path, {
        method, headers, redirect: 'error', signal: AbortSignal.timeout(15000),
        body: body === undefined ? undefined : JSON.stringify(body)
      });
      const text = await response.text();
      const data = response.headers.get('content-type')?.includes('application/json') ? JSON.parse(text) : text;
      assert.equal(response.status, expected, method + ' ' + path + ' — ' + (data?.message || response.status));
      const setCookie = response.headers.get('set-cookie');
      if (setCookie) cookie = setCookie.split(';')[0];
      return { data, headers: response.headers };
    }
    return {
      request,
      get cookie() { return cookie; },
      get: async (path, expected) => (await request('/api/' + path, { expected })).data,
      post: async (path, body, expected) => (await request('/api/' + path, { body, expected })).data,
      write: async (key, body, expected, nonce = randomUUID()) =>
        (await request('/api/record/' + key, { body, nonce, expected })).data,
      records: async expected => (await request('/api/records', { expected })).data,
      public: (path, body, expected, extra) =>
        request('/api/' + path, { origin: PUBLIC, body, expected, ...extra })
    };
  }
  return { start, client, get db() { return service.db; } };
}

test('school portal lifecycle on a persistent local database', { timeout: 120000 }, async t => {
  const f = await fixture(t);
  await f.start({ PILOT: 'false', PUBLIC_INTAKE: 'true' });
  const guest = f.client(), admin = f.client(), staff = f.client(), first = f.client(), second = f.client();
  const initial = { ...account, code: setup };
  const one = { name: 'Example One', course: 'Nursery', active: true };
  const two = { name: 'Example Two', course: 'UKG', active: true };
  const lead = { name: 'Sample Guardian', phone: '+1 202 555 0104', course: 'Nursery',
    topic: 'Campus tour', preferred: '2029-06-14', consent: true };
  const staffPass = 'Test classroom 17!';
  const firstPass = 'First sample parent 32!';
  let adminId, staffId, firstId, pushKey, childA, childB;

  await t.test('school launcher waits for the database and exposes only readiness', async () => {
    const denied = await guest.request('/readyz', { origin: 'https://example.org', expected: 403 });
    assert.equal(denied.headers.get('access-control-allow-origin'), null);
    const original = f.db.one;
    try {
      f.db.one = async () => { throw Error('private detail'); };
      assert.equal((await guest.request('/healthz')).data, 'Ready');
      const waiting = await guest.request('/readyz', { origin: PUBLIC, expected: 503 });
      assert.equal(waiting.data, 'Starting');
    } finally { f.db.one = original; }
    const ready = await guest.request('/readyz', { origin: PUBLIC });
    assert.equal(ready.data, 'Ready');
    assert.match(ready.headers.get('content-type'), /^text\/plain/);
    assert.equal(ready.headers.get('cache-control'), 'no-store');
    assert.equal(ready.headers.get('access-control-allow-origin'), PUBLIC);
    assert.equal(ready.headers.get('access-control-allow-credentials'), null);
    assert.equal(ready.headers.get('cross-origin-resource-policy'), 'cross-origin');
    assert.equal(ready.headers.get('set-cookie'), null);
  });

  await t.test('first administrator setup, one-use code and sign-in', async () => {
    assert.equal((await guest.request('/healthz')).data, 'Ready');
    const initialSession = await guest.get('session');
    assert.equal(initialSession.user, null);
    assert.equal(initialSession.pilot, false);
    assert.ok(!initialSession.publicKey);
    await guest.records(401);
    await guest.get('pulse', 401);
    await guest.write('student', one, 401);
    await guest.post('invitation', { code: 'invalid' }, 410);
    assert.deepEqual(await admin.post('invitation', { code: setup }), { initial: true, role: 'admin' });
    await admin.post('activate', { ...initial, password: 'too short' }, 400);
    const created = await admin.request('/api/activate', { body: initial });
    adminId = created.data.user.id;
    assert.equal(created.data.user.role, 'admin');
    assert.match(created.headers.get('set-cookie'), /HttpOnly/i);
    assert.match(created.headers.get('set-cookie'), /SameSite=Strict/i);
    assert.equal(created.headers.get('cache-control'), 'no-store');
    await guest.post('activate', initial, 410);
    await guest.post('invitation', { code: setup }, 410);
    const firstCookie = admin.cookie;
    await admin.post('logout', {});
    await admin.records(401);
    await admin.post('login', { username: account.username, password: 'different password' }, 401);
    const { user } = await admin.post('login', { ...account, username: 'OFFICE.TEST' });
    assert.equal(user.id, adminId);
    assert.notEqual(admin.cookie, firstCookie);
    const session = await admin.get('session');
    pushKey = session.publicKey;
    assert.equal(typeof pushKey, 'string');
    assert.ok(pushKey.length >= 80);
    const stored = await f.db.one('SELECT password FROM accounts WHERE id=$1', [adminId]);
    assert.notEqual(stored.password, account.password);
    assert.ok(!JSON.stringify(session).includes(stored.password));
    assert.ok(!JSON.stringify(await admin.records()).includes(stored.password));
  });

  await t.test('origin and JSON requirements protect private changes', async () => {
    for (const origin of [null, PUBLIC]) {
      const reply = await admin.request('/api/record/student', { origin, body: one, expected: 403 });
      assert.equal(reply.headers.get('access-control-allow-origin'), null);
    }
    await admin.request('/api/record/student', { body: one, type: 'text/plain', expected: 415 });
    await admin.post('record/student', one, 400);
    await admin.write('student', { ...one, course: 'Invalid' }, 400);
    assert.deepEqual((await admin.records()).students, []);
  });

  await t.test('anonymous visits store only a generated time and sequence number', async () => {
    const preflight = await guest.public('visit', undefined, 204, { method: 'OPTIONS' });
    assert.equal(preflight.headers.get('access-control-allow-origin'), PUBLIC);
    await guest.public('visit', {}, 403, { origin: null });
    await guest.public('visit', {}, 403, { origin: ORIGIN });
    await guest.public('visit', {}, 415, { type: 'text/plain' });
    const visit = await guest.public('visit', { name: 'Ignored Visitor', phone: '555555555' });
    assert.deepEqual(visit.data, { ok: true });
    assert.equal(visit.headers.get('set-cookie'), null);
    assert.equal(visit.headers.get('access-control-allow-origin'), PUBLIC);
    const raw = await f.db.rows('SELECT * FROM visits');
    assert.equal(raw.length, 1);
    assert.deepEqual(Object.keys(raw[0]).sort(), ['created', 'id']);
    const { visits, alerts } = await admin.records();
    assert.equal(visits.length, 1);
    assert.deepEqual(Object.keys(visits[0]), ['created']);
    assert.equal(alerts.subscribers, 0);
    assert.equal(alerts.whatsapp, 'Off');
    assert.equal(Number((await admin.get('pulse')).latest), 1);
  });

  await t.test('public enquiries require consent, approved origin and valid input', async () => {
    await guest.public('enquiry', lead, 403, { origin: ORIGIN });
    await guest.public('enquiry', { ...lead, consent: false }, 400);
    await guest.public('enquiry', { ...lead, website: 'filled' }, 400);
    await guest.public('enquiry', { ...lead, preferred: '2029-02-30' }, 400);
    await guest.public('enquiry', { ...lead, phone: '12' }, 400);
    assert.deepEqual((await guest.public('enquiry', { ...lead, stage: 'Enrolled' })).data, { ok: true });
    await guest.public('enquiry', lead, 429);
    const { leads } = await admin.records();
    assert.equal(leads.length, 1);
    assert.equal(leads[0].stage, 'New');
    assert.equal(leads[0].phone, lead.phone);
    assert.ok((await admin.get('pulse')).enquiry);
    await admin.write('lead', { ...leads[0], stage: 'Tour planned', note: 'Office follow-up' });
    assert.equal((await admin.records()).leads[0].stage, 'Tour planned');
  });

  async function invite(client, role, username, pw, students) {
    const added = await admin.write('invite', { role, username, name: username, students });
    const url = new URL(added.url);
    assert.equal(url.origin, ORIGIN);
    assert.equal(url.search, '');
    const code = new URLSearchParams(url.hash.slice(1)).get('activate');
    assert.deepEqual(await client.post('invitation', { code }), { role, username, initial: false });
    const { user } = await client.post('activate', { code, password: pw });
    assert.equal(user.role, role);
    assert.equal(user.id, added.id);
    await guest.post('invitation', { code }, 410);
    return user.id;
  }

  await t.test('create pupils, invite staff and link distinct families', async () => {
    childA = (await admin.write('student', one)).id;
    childB = (await admin.write('student', two)).id;
    await admin.write('invite', { name: 'No Link', username: 'missing.link', role: 'parent', students: [] }, 400);
    staffId = await invite(staff, 'staff', 'class.teacher', staffPass);
    firstId = await invite(first, 'parent', 'family.one', firstPass, [childA]);
    await invite(second, 'parent', 'family.two', 'Second sample parent 45!', [childB]);
    const { users } = await admin.records();
    assert.equal(users.length, 4);
    assert.ok(users.every(u => u.claimed && !('invite' in u) && !('password' in u)));
    assert.deepEqual(users.find(u => u.id === firstId).students, [childA]);
    assert.deepEqual((await staff.records()).users, []);
    assert.deepEqual((await first.records()).students.map(s => s.id), [childA]);
    assert.deepEqual((await second.records()).students.map(s => s.id), [childB]);
    assert.ok(!(await first.get('session')).publicKey);
    await first.get('pulse', 403);
    await first.post('push', {}, 403);
    await first.post('push/test', {endpoint:'https://example.org'},403);
    await guest.post('push/test', {endpoint:'https://example.org'},401);
    await admin.post('push/test', {endpoint:'https://example.org'},409);
    const endpoint='https://example.org'
    await first.post('push/status',{endpoint},403)
    await guest.post('push/status',{endpoint},401)
    assert.deepEqual(await admin.post('push/status',{endpoint}),{registered:false})
    const id=require('./records').digest(endpoint)
    await f.db.rows("INSERT INTO subscriptions(id,owner,sub) VALUES($1,$2,'{}'::jsonb)",[id,adminId])
    assert.deepEqual(await admin.post('push/status',{endpoint}),{registered:true})
    assert.deepEqual(await staff.post('push/status',{endpoint}),{registered:false})
    await admin.post('push',{unsubscribe:true,endpoint})
    assert.deepEqual(await admin.post('push/status',{endpoint}),{registered:false})
    assert.equal((await staff.records()).alerts.configured,false);
    await admin.post('push', { subscription: {} }, 400);
    await admin.write('access', { id: adminId, active: false }, 403);
    await staff.write('invite', { role: 'staff', username: 'extra', name: 'Extra' }, 403);
    await staff.write('access', { id: firstId, active: false }, 403);
    await first.write('student', { ...one, id: childA }, 403);
  });

  await t.test('attendance updates are unique per day and roll back incomplete batches', async () => {
    const save = (entries, expected, date = day) => staff.write('attendance', { date, entries }, expected);
    const a = { student: childA, status: 'Present' }, b = { student: childB, status: 'Absent' };
    await first.write('attendance', { date: day, entries: [a] }, 403);
    await save([a], 400, '2099-05-01');
    await save([a, b]);
    await save([{ ...a, status: 'Absent' }]);
    await save([a, { ...b, status: 'Unknown' }], 400);
    assert.deepEqual((await first.records()).attendance, [{ ...a, date: day, status: 'Absent' }]);
    await save([{ ...a, status: 'Unmarked' }]);
    assert.deepEqual((await first.records()).attendance, []);
    await save([a]);
    assert.equal((await staff.records()).attendance.length, 2);
    assert.deepEqual((await second.records()).attendance, [{ ...b, date: day }]);
  });

  await t.test('fees use exact paise and retry identifiers prevent duplicate ledger entries', async () => {
    const fee = { student: childA, kind: 'Charge', amount: '1234.56', note: 'Term fee', date: day };
    await staff.write('fee', fee, 403);
    await first.write('fee', fee, 403);
    const nonce = randomUUID();
    await admin.write('fee', { ...fee, amount: '1.001' }, 400, nonce);
    await admin.write('fee', fee, 200, nonce);
    await admin.write('fee', fee, 409, nonce);
    await admin.write('fee', { ...fee, amount: '234.56', kind: 'Payment' });
    await admin.write('fee', { ...fee, student: childB, note: 'Second private fee', amount: '551.01' });
    const fees = (await first.records()).fees;
    assert.equal(fees.length, 2);
    assert.ok(fees.every(fee => fee.student === childA));
    assert.equal(fees.find(fee => fee.kind === 'Charge').amount, 1234.56);
    const stored = await f.db.one("SELECT paise FROM fees WHERE student=$1 AND kind='Charge'", [childA]);
    assert.equal(stored.paise, 123456);
    assert.equal((await second.records()).fees.length, 1);
  });

  await t.test('messages and notices are confined to the correct family and course', async () => {
    await first.write('message', { student: childA, body: 'First family question' });
    await staff.write('message', { student: childA, body: 'Teacher response' });
    await second.write('message', { student: childB, body: 'Second family question' });
    await first.write('message', { student: childB, body: 'Unrelated family' }, 403);
    await first.write('notice', { title: 'Class', body: 'Hello' }, 403);
    await staff.write('notice', { title: 'All families', body: 'Shared announcement' });
    const targeted = await staff.write('notice', { title: 'UKG update', course: 'UKG', body: 'UKG only' });
    const own = await first.get('records?student=' + childB);
    assert.deepEqual(own.messages.map(m => m.role).sort(), ['parent', 'staff']);
    assert.deepEqual(own.notices.map(n => n.title), ['All families']);
    assert.ok(own.messages.every(m => m.student === childA));
    for (const field of ['leads', 'users', 'visits', 'alerts']) assert.ok(!(field in own));
    for (const secret of [childB, two.name, 'Second family question', 'Second private fee', 'UKG only', lead.phone])
      assert.ok(!JSON.stringify(own).includes(secret));
    const other = await second.records();
    assert.deepEqual(other.messages.map(m => m.body), ['Second family question']);
    assert.equal(other.notices.length, 2);
    await staff.write('removeNotice', { id: targeted.id });
    assert.equal((await second.records()).notices.length, 1);
    assert.equal((await admin.records()).messages.length, 3);
  });

  await t.test('archiving a student immediately removes family access', async () => {
    await admin.write('student', { ...one, id: childA, active: false });
    const hidden = await first.records();
    for (const group of ['students', 'fees', 'attendance', 'messages']) assert.deepEqual(hidden[group], []);
    await first.write('message', { student: childA, body: 'Archived' }, 403);
    await admin.write('student', { ...one, id: childA });
    assert.equal((await first.records()).messages.length, 2);
  });

  await t.test('deactivation revokes sessions, reactivation requires sign-in and reset revokes old credentials', async () => {
    const credentials = { username: 'family.one', password: firstPass };
    await admin.write('access', { id: firstId, active: false });
    await first.records(401);
    await first.post('login', credentials, 401);
    await admin.write('access', { id: firstId, active: true, students: [childA] });
    await first.records(401);
    await first.post('login', credentials);
    const reset = await admin.write('reinvite', { id: firstId });
    const code = new URLSearchParams(new URL(reset.url).hash.slice(1)).get('activate');
    await first.records(401);
    await first.post('login', credentials, 401);
    await first.post('activate', { code, password: 'Replacement sample 72!' });
    await first.post('activate', { code, password: firstPass }, 410);
    assert.equal((await first.records()).students[0].id, childA);
    await first.post('login', credentials, 401);
    const alternate = f.client();
    await alternate.post('login', { username: 'class.teacher', password: staffPass });
    await staff.post('password', { old: staffPass, password: 'Updated classroom 36!' });
    await alternate.records(401);
    assert.equal((await staff.get('session')).user.id, staffId);
  });

  await t.test('database survives restart and pilot blocks enquiries without losing school records', async () => {
    await f.start();
    const reopened = f.client();
    assert.equal((await reopened.get('session')).pilot, true);
    await reopened.post('invitation', { code: setup }, 410);
    await reopened.post('login', account);
    assert.equal((await reopened.get('session')).publicKey, pushKey);
    await guest.public('enquiry', lead, 409);
    const state = await reopened.records();
    assert.equal(state.leads.length, 1);
    assert.equal(state.users.length, 4);
    assert.equal(state.students.length, 2);
    assert.equal(state.attendance.length, 2);
    assert.equal(state.fees.length, 3);
    assert.equal(state.messages.length, 3);
    assert.equal(state.visits.length, 1);
    assert.equal(state.notices.length, 1);
    await first.post('login', { username: 'family.one', password: 'Replacement sample 72!' });
    assert.deepEqual((await first.records()).students.map(s => s.id), [childA]);
    await f.db.rows("UPDATE sessions SET touched=now()-interval '31 minutes' WHERE owner=$1", [firstId]);
    await first.records(401);
    await f.db.rows("UPDATE sessions SET born=now()-interval '13 hours' WHERE owner=$1", [staffId]);
    await staff.records(401);
  });
});
