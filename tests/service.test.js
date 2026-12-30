// Runs app/service/buttons.js against a pretend TV:  node tests/buttons.test.js
// Every scenario has its own process and ports, and they run side by side.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const { fork } = require('node:child_process');

const NETFLIX = { app: 'org.tizen.netflix-app', name: 'Netflix', ids: ['3201907018807'], target: 'S.Stremio', targetName: 'Stremio' };
const STREMIO = { app: 'S.Stremio', name: 'Stremio', ids: [], target: 'P.Plex', targetName: 'Plex' };
const wait = ms => new Promise(r => setTimeout(r, ms));

const scenarios = {
  async 'redirects every press'({ tv, rules, press }) {
    await rules([NETFLIX]);
    await press('3201907018807');
    assert.deepStrictEqual(tv.launches, ['S.Stremio']);
    await press('3201907018807');
    assert.strictEqual(tv.launches.length, 2);
  },
  async 'opens normally when asked to, once'({ tv, rules, press, call }) {
    await rules([NETFLIX]);
    await call('POST', '/allow', { app: NETFLIX.app });
    await press('3201907018807');
    assert.strictEqual(tv.launches.length, 0);
    tv.visible = null; await wait(700);
    await press('3201907018807');
    assert.strictEqual(tv.launches.length, 1);
  },
  async 'does not chain rules'({ tv, rules, press }) {
    await rules([NETFLIX, STREMIO]);
    await press('3201907018807'); await wait(700);
    assert.deepStrictEqual(tv.launches, ['S.Stremio']);
  },
  // Seen on a Q60D: the Tizen id is known, but always "not visible".
  async 'trusts the store number over the Tizen id'({ tv, rules, press }) {
    await rules([{ ...NETFLIX, app: 'D.DisneyPlus', name: 'Disney+', ids: ['3201901017640'] }]);
    await press('3201901017640');
    assert.deepStrictEqual(tv.launches, ['S.Stremio']);
  },
  async 'leaves an app that was already open'({ tv, rules }) {
    tv.visible = '3201907018807';
    await rules([NETFLIX]); await wait(900);
    assert.strictEqual(tv.launches.length, 0);
  },
  async 'tries three times, never forever'({ tv, rules, press }) {
    tv.obeys = false;
    await rules([NETFLIX]);
    await press('3201907018807'); await wait(6000);
    assert.strictEqual(tv.launches.length, 3);
  },
  async 'stops when the rule is removed'({ tv, rules, press }) {
    await rules([NETFLIX]); await rules([]);
    await press('3201907018807');
    assert.strictEqual(tv.launches.length, 0);
  },
  async 'reports an app the TV does not know'({ rules, call }) {
    await rules([{ ...NETFLIX, app: 'x.y', ids: ['1'] }]); await wait(900);
    assert.strictEqual((await call('GET', '/status')).body.rules[0].supported, false);
  },
  async 'refuses web pages and bad input'({ call }) {
    assert.strictEqual((await call('POST', '/rules', [], { origin: 'https://example.com' })).code, 403);
    assert.strictEqual((await call('POST', '/rules', [], { origin: 'file://' })).code, 200);
    assert.strictEqual((await call('POST', '/rules', [], { origin: 'null' })).code, 200);
    assert.strictEqual((await call('POST', '/rules', [{ app: 'a' }])).code, 400);
    assert.strictEqual((await call('POST', '/rules', [{ ...NETFLIX, target: NETFLIX.app }])).code, 400);
    assert.strictEqual((await call('GET', '/other')).code, 404);
  }
};

async function child(name) {
  const tv = { visible: null, obeys: true, launches: [] };
  const known = ['3201907018807', '3201901017640', 'D.DisneyPlus', 'S.Stremio'];
  global.tizen = { application: { launch(id, ok) {
    tv.launches.push(id);
    setTimeout(() => { if (tv.obeys) tv.visible = id; ok(); }, 50);
  } } };
  const api = http.createServer((q, r) => {
    const id = q.url.split('/').pop();
    if (!known.includes(id)) { r.statusCode = 404; return r.end('{}'); }
    r.end(JSON.stringify({ id, visible: tv.visible === id }));
  });
  await new Promise(r => api.listen(0, '127.0.0.1', r));
  const free = http.createServer();
  await new Promise(r => free.listen(0, '127.0.0.1', r));
  const port = free.address().port;
  await new Promise(r => free.close(r));
  process.env.BTN_TV_API_PORT = String(api.address().port);
  process.env.BTN_PORT = String(port);
  const service = require('../app/service/buttons.js');
  service.onStart(); service.onRequest();

  const call = (method, path, body, headers) => new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path, method, headers }, res => {
      let t = ''; res.on('data', d => t += d); res.on('end', () => resolve({ code: res.statusCode, body: JSON.parse(t) }));
    });
    req.on('error', reject);
    req.end(body && JSON.stringify(body));
  });
  await wait(100);
  await scenarios[name]({
    tv, call,
    rules: async list => { assert.strictEqual((await call('POST', '/rules', list)).code, 200); await wait(1000); },
    press: async id => { tv.visible = id; await wait(800); }
  });
}

if (process.env.BTN_SCENARIO) {
  child(process.env.BTN_SCENARIO).then(() => process.exit(0), e => { console.error(e); process.exit(1); });
} else {
  test('remote buttons', { concurrency: true }, async t => {
    await Promise.all(Object.keys(scenarios).map(name => t.test(name, () => new Promise((resolve, reject) => {
      const p = fork(__filename, [], { env: { ...process.env, BTN_SCENARIO: name, NODE_TEST_CONTEXT: '' } });
      p.on('exit', code => code ? reject(new Error('failed, see above')) : resolve());
    }))));
  });
}
