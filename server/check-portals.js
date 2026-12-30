'use strict'
// Standalone check. No public routes, personal data, persistent test accounts or real sends.
// node check-portals.js --local     uses PGlite in memory even if Neon is configured.
// node check-portals.js --neon      requires a direct, certificate-verified Neon connection.
const assert = require('node:assert/strict')
const { once } = require('node:events')
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const { randomUUID } = require('node:crypto')
const { token, digest, today } = require('./records')
const { pgOptions } = require('./db')
const create = require('./app')
const names = 'settings accounts sessions students guardians leads attendance fees messages notices visits audit retries subscriptions alert_state'.split(' ').sort()
let stage = 'isolation'

async function isolated(run) {
  const local = process.argv.includes('--local')
  const hosted = process.argv.includes('--neon')
  assert(!(local && hosted))
  const url = !local && process.env.NEON_DATABASE_URL
  if (hosted) assert(url)
  const conn = url
    ? new (require('pg').Client)({...pgOptions(url, true), application_name: 'childmate-temp-check', statement_timeout: 10000})
    : new (require('@electric-sql/pglite').PGlite)('memory://')
  if (url) {
    conn.on('error', () => { process.exitCode = 1 })
    await conn.connect()
  }
  const query = (sql, values) => conn.query(sql, values)
  const rows = async (sql, values) => (await query(sql, values)).rows
  let txStarted = false
  try {
    await query('BEGIN')
    txStarted = true
    // Keep the connection pinned. Neither the test nor the application looks up public tables.
    await query('SET LOCAL search_path TO pg_temp')
    await query("SET LOCAL lock_timeout TO '3s'")
    const source = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8')
    const statements = source.split(';').map(s => s.trim()).filter(Boolean)
    const temp = statements.filter(s => /^CREATE TABLE IF NOT EXISTS [a-z_]+ \(/.test(s))
    const seed = "INSERT INTO alert_state(id,value) VALUES(1,'{}'::jsonb) ON CONFLICT DO NOTHING"
    assert.equal(statements.filter(s => s === seed).length, 1)
    assert(statements.every(s => temp.includes(s) || s === seed || s.startsWith('CREATE INDEX IF NOT EXISTS ')))
    assert.deepEqual(temp.map(s => s.split(' ')[5]).sort(), names)
    for (const statement of temp) {
      assert(!statement.includes('.'))
      await query(statement.replace(/^CREATE TABLE IF NOT EXISTS /, 'CREATE TEMP TABLE '))
    }
    const guard = async () => {
      assert.equal((await rows('SHOW search_path'))[0].search_path, 'pg_temp')
      const found = await rows(`SELECT relname FROM pg_catalog.pg_class
        WHERE relnamespace = pg_catalog.pg_my_temp_schema() AND relpersistence = 't'
        AND relkind IN ('r','S') AND oid = pg_catalog.to_regclass(relname::text)`)
      assert.deepEqual(found.map(r => r.relname).sort(), [...names, 'visits_id_seq', 'audit_id_seq'].sort())
    }
    await guard()
    await query(seed)
    const io = {
      rows: (sql, values) => {
        assert(/^(SELECT|INSERT|UPDATE|DELETE)\s/i.test(sql) && !/;|\bpublic\s*\./i.test(sql))
        return rows(sql, values)
      },
      async one(sql, values) { return (await io.rows(sql, values))[0] }
    }
    const db = {
      ...io, async close() {}, // The outer transaction belongs to this check.
      async tx(fn) {
        await query('SAVEPOINT request')
        try { return await fn(io) }
        catch (e) { await query('ROLLBACK TO SAVEPOINT request'); throw e }
        finally { await query('RELEASE SAVEPOINT request') }
      }
    }
    await run(db)
    stage = 'cleanup'
    await guard()
    await query('ROLLBACK')
    txStarted = false
    const remaining = await rows(`SELECT relname FROM pg_catalog.pg_class
      WHERE relnamespace = pg_catalog.pg_my_temp_schema() AND relkind IN ('r','S') AND relpersistence = 't'`)
    assert.equal(remaining.length, 0)
  } finally {
    try { if (txStarted) await query('ROLLBACK') }
    finally { if (url) await conn.end(); else await conn.close() }
  }
  console.log('Childmate portal checks passed on ' + (url ? 'Neon' : 'local PGlite') +
    ' · owner, staff, two families, attendance, fees, notices, messages, visit pulse, session controls · temporary data rolled back')
}

async function exercise(db) {
  stage = 'startup'
  const listener = http.createServer()
  listener.listen(0, '127.0.0.1')
  await once(listener, 'listening')
  let service
  try {
    const origin = 'http://127.0.0.1:' + listener.address().port
    const site = 'https://childmate.invalid'
    const code = token()
    // Never pass the deployment environment, owner link, messaging credentials or a live DB URL.
    service = await create({
      APP_ORIGIN: origin, PUBLIC_URL: site, PILOT: 'false', WHATSAPP_ENABLED: 'false',
      SETUP_HASH: digest(code), SETUP_UNTIL: new Date(Date.now() + 600000).toISOString()
    }, db)
    assert.equal(service.db, db)
    listener.on('request', service.app)
    const makeClient = (clientOrigin = origin) => {
      let cookie = ''
      return async function request(endpoint, body, status = 200) {
        const headers = {'Content-Type': 'application/json', Origin: clientOrigin, 'X-Request-ID': randomUUID()}
        if (cookie) headers.Cookie = cookie
        const res = await fetch(origin + '/api/' + endpoint, {
          method: body ? 'POST' : 'GET', body: JSON.stringify(body), headers, redirect: 'error', signal: AbortSignal.timeout(20000)
        })
        assert.equal(res.status, status)
        const set = res.headers.get('set-cookie')
        if (set) cookie = set.split(';')[0]
        return res.json()
      }
    }
    const guest = makeClient(), owner = makeClient(), visitor = makeClient(site)
    stage = 'readiness'
    const ready = await fetch(origin + '/readyz', {headers:{Origin:site},signal:AbortSignal.timeout(20000)})
    assert.equal(ready.status, 200)
    assert.equal(ready.headers.get('access-control-allow-origin'), site)
    assert.equal(ready.headers.get('set-cookie'), null)
    assert.match(ready.headers.get('content-type'), /^text\/plain/)
    assert.equal(await ready.text(), 'Ready')
    stage = 'ownership'
    await guest('records', undefined, 401)
    assert.equal((await guest('session')).pilot,false)
    await visitor('enquiry',{consent:true},409)
    const setup = await owner('invitation', {code})
    assert.equal(setup.initial, true)
    const ownerLogin = {username:'sample-office', password:token()}
    await owner('activate', {code, name:'Sample Office', ...ownerLogin})
    await guest('invitation', {code}, 410)
    assert.equal((await owner('session')).user.role, 'admin')
    stage = 'invites'
    const add = async course => (await owner('record/student', {name:'Sample ' + course, course, active:true})).id
    const a = await add('LKG'), b = await add('UKG')
    async function invite(username, role, students) {
      const client = makeClient()
      const {url, id} = await owner('record/invite', {name:'Sample ' + username, username, role, students})
      assert.equal(new URL(url).origin, origin)
      const code = new URLSearchParams(new URL(url).hash.slice(1)).get('activate')
      const login = {username, password:token()}
      assert.equal((await client('invitation',{code})).role, role)
      await client('activate', {code, password:login.password})
      await guest('invitation', {code}, 410)
      assert.equal((await client('session')).user.role, role)
      return {client, login, id}
    }
    const teacher = await invite('teacher','staff',[])
    const guardian = await invite('guardian-a','parent',[a])
    const other = await invite('guardian-b','parent',[b])
    const staff = teacher.client, family = guardian.client
    stage = 'school records'
    const date = today()
    await staff('record/attendance',{date,entries:[{student:a,status:'Present'},{student:b,status:'Absent'}]})
    const fee = {student:a, kind:'Charge', date, amount:'135.45', note:'Sample fee'}
    await staff('record/fee',fee,403)
    await owner('record/fee',fee)
    await staff('record/notice',{course:'LKG',title:'Class notice',body:'Sample notice',date})
    await family('record/message',{student:a,body:'Sample question'})
    assert.equal((await staff('records')).messages[0].body,'Sample question')
    await staff('record/message',{student:a,body:'Sample reply'})
    stage = 'family isolation'
    await family('record/message',{student:b,body:'Rejected'},403)
    await other.client('record/message',{student:a,body:'Rejected'},403)
    await family('record/fee',fee,403)
    await family('pulse',undefined,403)
    await family('push/status',{endpoint:site},403)
    assert.equal((await staff('push/status',{endpoint:site})).registered,false)
    for (const [client, student, status] of [[family,a,'Present'],[other.client,b,'Absent']]) {
      const state = await client('records')
      assert.deepEqual(state.students.map(s=>s.id), [student])
      assert.deepEqual(state.attendance, [{student,date,status}])
      assert.deepEqual(state.notices.map(n=>n.title),student===a?['Class notice']:[])
      assert.deepEqual(state.fees.map(f=>f.amount),student===a?[135.45]:[])
      assert.deepEqual(state.messages.map(m=>m.body).sort(),student===a?['Sample question','Sample reply']:[])
      for (const key of ['visits','alerts','leads','users']) assert(!(key in state))
    }
    stage = 'anonymous visits'
    assert.equal((await staff('pulse')).latest,null)
    await visitor('visit',{})
    assert.equal(Number((await staff('pulse')).latest),1)
    const office = await staff('records')
    assert.equal(office.visits.length,1)
    assert.deepEqual(Object.keys(office.visits[0]),['created'])
    assert.equal(office.alerts.subscribers,0)
    assert.equal(office.alerts.configured,false)
    stage = 'session controls'
    for (const {client,login} of [teacher,guardian,{client:owner,login:ownerLogin}]) {
      await client('logout',{})
      await client('records',undefined,401)
      await client('login',login)
      assert.equal((await client('session')).user.username, login.username)
    }
    await owner('record/access',{id:other.id,active:false})
    await other.client('records',undefined,401)
  } finally {
    listener.closeAllConnections()
    await new Promise(resolve => listener.close(resolve))
    if (service) await service.close()
  }
}
// Gate the hosted release on the same checks without running them on a local npm install.
const renderBuild = process.argv.includes('--render-build')
if (require.main === module && (!renderBuild || (process.env.RENDER === 'true' && process.env.NEON_DATABASE_URL))) isolated(exercise).catch(() => {
  // Neither database errors nor failed assertions about requests should ever expose details.
  console.error('Childmate portal checks failed during ' + stage)
  process.exitCode = 1
})
