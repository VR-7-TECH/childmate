'use strict';

const crypto = require('node:crypto');
const https = require('node:https');
const dns = require('node:dns');
const { BlockList } = require('node:net');

const ALERTS = {
  visit: 'Someone opened the school website.',
  enquiry: 'A new admissions enquiry is ready in the staff portal.'
};
const PUSH_PATHS = new Map([
  ['fcm.googleapis.com', /^\/(?:fcm\/send|wp)\/[A-Za-z0-9_:=.-]+$/],
  ['updates.push.services.mozilla.com', /^\/wpush\/v[12]\/[A-Za-z0-9_=-]+$/],
  ['web.push.apple.com', /^\/[A-Za-z0-9_=-]+$/]
]);
const WNS = /^[a-z0-9][a-z0-9-]{0,60}\.notify\.windows\.com$/;
const serviceHost = host => PUSH_PATHS.has(host) || WNS.test(host);

// Resolve at connection time. Give the TLS client only public A records for a
// known provider. web-push uses https.request, which does not follow redirects.
const special = new BlockList();
for (const cidr of [
  '0.0.0.0/8', '10.0.0.0/8', '100.64.0.0/10', '127.0.0.0/8', '169.254.0.0/16',
  '172.16.0.0/12', '192.0.0.0/24', '192.0.2.0/24', '192.88.99.0/24',
  '192.168.0.0/16', '198.18.0.0/15', '198.51.100.0/24', '203.0.113.0/24',
  '224.0.0.0/3'
]) {
  const [ip, prefix] = cidr.split('/');
  special.addSubnet(ip, Number(prefix));
}
const pushAgent = new https.Agent({
  keepAlive: true, maxSockets: 8, timeout: 8000,
  lookup(host, options, cb) {
    if (!serviceHost(host)) return cb(new Error('Unknown push provider'));
    dns.lookup(host, { all: true, family: 4 }, (error, rows) => {
      if (error) return cb(error);
      const safe = rows.filter(r => r.family === 4 && !special.check(r.address));
      if (!safe.length) return cb(new Error('No public address for push provider'));
      return options.all ? cb(null, safe) : cb(null, safe[0].address, 4);
    });
  }
});

function key(value, size) {
  if (typeof value !== 'string' || !/^[\w-]{1,88}$/.test(value)) return false;
  const raw = Buffer.from(value, 'base64url');
  return raw.length === size && raw.toString('base64url') === value;
}

function validate(subscription) {
  const { endpoint, keys } = subscription || {};
  const { p256dh, auth } = keys || {};
  if (typeof endpoint !== 'string' || endpoint.length > 2048 || !URL.canParse(endpoint))
    throw new Error('Invalid push endpoint');
  const url = new URL(endpoint);
  const path = url.pathname + url.search;
  const rule = WNS.test(url.hostname)
    ? /^\/w\/\?token=[a-zA-Z0-9%_+./=-]+$/
    : PUSH_PATHS.get(url.hostname);
  if (endpoint !== 'https://' + url.hostname + path || !rule?.test(path))
    throw new Error('Unsupported push provider');
  if (!key(auth, 16) || !key(p256dh, 65) || Buffer.from(p256dh, 'base64url')[0] !== 4)
    throw new Error('Invalid push keys');
  // Let the platform validate that this is a usable public key.
  crypto.ECDH.convertKey(Buffer.from(p256dh, 'base64url'), 'prime256v1');
  return { endpoint, keys: { p256dh, auth } };
}

function vapid(env) {
  const { VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey, VAPID_SUBJECT: subject } = env;
  if (!key(publicKey, 65) || !key(privateKey, 32) || !URL.canParse(subject)) return null;
  const contact = new URL(subject);
  if (!['https:', 'mailto:'].includes(contact.protocol) || contact.username || contact.password)
    return null;
  try {
    const pair = crypto.createECDH('prime256v1');
    pair.setPrivateKey(Buffer.from(privateKey, 'base64url'));
    if (pair.getPublicKey().toString('base64url') === publicKey)
      return { publicKey, privateKey, subject };
  } catch { /* Invalid settings disable this channel only. */ }
  return null;
}

function sameText(a, b) {
  return typeof a === 'string' && Buffer.byteLength(a) === Buffer.byteLength(b)
    && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

// Leave five minutes of headroom before the 24-hour service window ends.
const WINDOW = (24 * 60 - 5) * 60 * 1000;
const GRAPH = 'https://graph.facebook.com/v27.0/';

function createNotifications({ getState, setState, remove }, dependencies = {}) {
  const { env = process.env, now = Date.now, fetch = globalThis.fetch } = dependencies;
  const vapidDetails = vapid(env);
  const webPush = vapidDetails && (dependencies.webPush || require('web-push'));

  const {
    WHATSAPP_ENABLED, WHATSAPP_NO_BILLING, WHATSAPP_ACCESS_TOKEN: token,
    WHATSAPP_APP_SECRET: secret, WHATSAPP_VERIFY_TOKEN: verify,
    WHATSAPP_ACCOUNT_ID: account, WHATSAPP_PHONE_ID: phone,
    WHATSAPP_RECIPIENT: recipient
  } = env;
  const enabled = WHATSAPP_ENABLED === 'true' && WHATSAPP_NO_BILLING === 'true'
    && [token, secret, verify].every(s => typeof s === 'string' && s.trim().length >= 16)
    && [phone, account].every(s => /^\d{5,24}$/.test(s))
    && /^[1-9]\d{7,14}$/.test(recipient);
  // Consent is bound to the app secret, account, sender and recipient.
  const scope = enabled && crypto.createHmac('sha256', secret)
    .update([account, phone, recipient].join('/')).digest('hex');
  let lastCheck = '';
  let queue = Promise.resolve();
  let halted = false;

  function active(state) {
    return enabled && !halted && state?.scope === scope && state.optedIn === true
      && Number.isSafeInteger(state.at) && state.at <= now() && now() < state.at + WINDOW;
  }

  function status(state) {
    if (WHATSAPP_ENABLED !== 'true') return 'Off';
    if (!enabled) return 'Setup incomplete';
    if (halted) return 'Paused after a storage error';
    if (state?.scope !== scope) return 'Waiting for START';
    if (!state.optedIn) return 'Stopped';
    if (!active(state)) return 'Expired · send START';
    return lastCheck || 'Opted in · pending free delivery check';
  }

  async function command(payload) {
    if (payload?.object !== 'whatsapp_business_account' || !Array.isArray(payload.entry)) return;
    let next;
    for (const entry of payload.entry) {
      if (entry?.id !== account || !Array.isArray(entry.changes)) continue;
      for (const change of entry.changes) {
        const value = change?.value;
        if (change?.field !== 'messages' || value?.messaging_product !== 'whatsapp'
            || value.metadata?.phone_number_id !== phone || !Array.isArray(value.messages)) continue;
        for (const message of value.messages) {
          if (message?.from !== recipient || message.type !== 'text'
              || typeof message.text?.body !== 'string' || !/^\d{10}$/.test(message.timestamp)) continue;
          const action = message.text.body.trim().toUpperCase();
          const at = Number(message.timestamp) * 1000;
          if (!['START', 'STOP'].includes(action)
              || (action === 'START' && (at > now() || at + WINDOW <= now()))) continue;
          if (!next || at > next.at || (at === next.at && action === 'STOP'))
            next = { scope, at, optedIn: action === 'START' };
        }
      }
    }
    if (!next) return;
    const previous = await getState();
    if (previous?.scope === scope && (previous.at > next.at
        || (previous.at === next.at && (next.optedIn || !previous.optedIn)))) return;
    await setState(next);
    lastCheck = '';
    halted = false;
  }

  function register(app, express) {
    app.get('/api/whatsapp', (req, res) => {
      if (!enabled) return res.sendStatus(404);
      const challenge = req.query['hub.challenge'];
      if (req.query['hub.mode'] !== 'subscribe' || !sameText(req.query['hub.verify_token'], verify)
          || typeof challenge !== 'string' || !/^\d{1,128}$/.test(challenge)) return res.sendStatus(403);
      return res.type('text/plain').send(challenge);
    });
    app.post('/api/whatsapp', express.raw({ type: 'application/json', limit: '256kb', inflate: false }),
      async (req, res) => {
        if (!enabled) return res.sendStatus(404);
        if (!Buffer.isBuffer(req.body)) return res.sendStatus(400);
        const digest = crypto.createHmac('sha256', secret).update(req.body).digest('hex');
        if (!sameText(req.get('X-Hub-Signature-256'), 'sha256=' + digest)) return res.sendStatus(403);
        let data;
        try { data = JSON.parse(req.body.toString('utf8')); }
        catch { return res.sendStatus(400); }
        // Serialize webhook deliveries so retries cannot undo a newer STOP.
        const pending = queue.then(() => command(data));
        queue = pending.catch(() => { halted = true; });
        try { await pending; }
        catch { return res.sendStatus(503); }
        return res.sendStatus(200);
      });
  }

  async function push({ id, sub }, payload) {
    try {
      await webPush.sendNotification(validate(sub), payload, {
        vapidDetails, TTL: 600, timeout: 8000, agent: pushAgent
      });
    } catch (error) {
      if (error?.statusCode === 404 || error?.statusCode === 410) await remove(id);
    }
  }

  function graph(path, data) {
    return fetch(GRAPH + path, {
      method: data ? 'POST' : 'GET', redirect: 'error', cache: 'no-store',
      signal: AbortSignal.timeout(7000),
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: data ? JSON.stringify(data) : undefined
    });
  }

  async function whatsapp(body) {
    if (!enabled) return;
    try {
      const initial = queue;
      await initial;
      const consent = await getState();
      if (queue !== initial || !active(consent)) return;
      // A 24-hour window is necessary but no longer sufficient for zero cost.
      // Do not assume any monthly free quota remains. Verify sender and policy.
      const check = await graph(account + '?fields=id,service_pricing_policy_info,phone_numbers%7Bid%7D');
      const info = check.ok && await check.json();
      const policy = info?.service_pricing_policy_info;
      if (info?.id !== account || policy?.policy !== 'PAID_EXEMPT'
          || !Array.isArray(info.phone_numbers?.data) || !info.phone_numbers.data.some(p => p?.id === phone)
          || (policy.start_time !== undefined &&
            (!Number.isSafeInteger(policy.start_time) || policy.start_time * 1000 > now()))
          || (policy.end_time !== undefined &&
            (!Number.isSafeInteger(policy.end_time) || policy.end_time * 1000 <= now() + 86400000))) {
        lastCheck = 'Paused · free delivery unverified';
        return;
      }
      // Honour a STOP or expiry that occurred while checking the account.
      const settled = queue;
      await settled;
      const current = await getState();
      if (settled !== queue || !active(current) || current.at !== consent.at) return;
      const response = await graph(phone + '/messages', {
        messaging_product: 'whatsapp', recipient_type: 'individual', to: recipient,
        type: 'text', text: { preview_url: false, body: 'Childmate Play School\n' + body }
      });
      const receipt = response.ok && await response.json();
      lastCheck = receipt?.messages?.[0]?.id ? 'Last alert accepted' : 'Last alert failed';
    } catch { lastCheck = 'Delivery unavailable'; }
  }

  async function notify(event, subscriptions = []) {
    if (event?.kind !== 'visit' && event?.kind !== 'enquiry') return;
    // Only fixed strings leave the server. Never serialize an event or a visitor's details.
    const body = ALERTS[event.kind];
    const payload = JSON.stringify({ title: 'Childmate Play School', body });
    const jobs = webPush ? subscriptions.map(sub => push(sub, payload)) : [];
    jobs.push(whatsapp(body));
    await Promise.allSettled(jobs);
  }

  return { validate, status, register, notify, publicKey: vapidDetails?.publicKey || '' };
}

module.exports = { createNotifications };
