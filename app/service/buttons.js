// Background service: makes the app buttons of the remote open other apps.
//
// Tizen does not give an app the remote's Netflix key while another app is on screen.
// So this watches for the button's own app to appear and opens the chosen app over it.
// The app starts the service and sends it the choices (native.js), which it also saves for its next
// start. It keeps running in standby, but not after the TV was unplugged: then the app must be opened once.
//
// ES5, because older TVs run an old Node.js.
'use strict';

var fs = require('fs');
var http = require('http');

var PORT = Number(process.env.BTN_PORT) || 8096;
var TV_API_PORT = Number(process.env.BTN_TV_API_PORT) || 8001;
// The app's own data folder, the only place where a Q60D lets this service keep a file
var FILE = process.env.BTN_FILE || '/opt/usr/home/owner/apps_rw/MotekeyTz0/data/rules.json';
var POLL_MS = 300;
var SETTLE_MS = 900;       // after the TV accepted a launch, the button's app should be gone by now
var NO_ANSWER_MS = 4000;   // the TV said nothing about a launch
var MAX_TRIES = 3;
var ALLOW_MS = 30000;      // how long "open this one normally" waits for the app to appear
var MAX_LOG = 100;

var rules = [];            // { app, name, target, targetName, ids, id, supported, open, pending }
var allowed = {};          // app id -> time until which its next opening is left alone
var entries = [];
var startedAt = null;
var server = null;
var timer = null;
var busy = false;

function log(text) {
  entries.push({ t: Date.now(), text: text });
  if (entries.length > MAX_LOG) entries.shift();
}

function message(e) { return e ? (e.name ? e.name + ': ' : '') + (e.message || e) : 'unknown'; }

// ---------- What is on screen ----------

// done(visible, notFound): visible is null when the TV gave no usable answer.
function isVisible(id, done) {
  var finished = false;
  function end(visible, notFound) {
    if (finished) return;
    finished = true;
    done(visible, notFound);
  }
  var req = http.get({
    host: '127.0.0.1', port: TV_API_PORT, agent: false,
    path: '/api/v2/applications/' + encodeURIComponent(id)
  }, function (res) {
    var text = '';
    res.setEncoding('utf8');
    res.on('data', function (d) { text += d; });
    res.on('end', function () {
      var body = null;
      try { body = JSON.parse(text); } catch (e) { /* not JSON */ }
      if (body && typeof body.visible === 'boolean') end(body.visible, false);
      else end(null, res.statusCode === 404);
    });
  });
  // The first answer can take 1.6 s; after that it is about 25 ms.
  req.setTimeout(3000, function () { req.abort(); end(null, false); });
  req.on('error', function () { end(null, false); });
}

// The ids are tried in turn until the TV recognises one, store numbers first: a Q60D also
// answers to Disney+'s Tizen id, but then says visible: false while it is on screen.
function readRule(rule, done) {
  var id = rule.id || rule.ids[rule.tryAt];
  isVisible(id, function (visible, notFound) {
    if (visible !== null) {
      if (!rule.id) { rule.id = id; rule.supported = true; }
      return done(visible);
    }
    if (!rule.id && notFound) {
      rule.tryAt = (rule.tryAt + 1) % rule.ids.length;
      if (rule.tryAt === 0 && rule.supported === null) {
        rule.supported = false;
        log(rule.name + ': the TV does not know this app');
      }
    }
    done(null);
  });
}

// ---------- Opening the other app ----------

function launch(rule) {
  var pending = rule.pending;
  pending.tries++;
  pending.triedAt = Date.now();
  pending.acceptedAt = null;
  // The chosen app may itself have a rule; opening it from here must not start a chain.
  allow(rule.target);
  function refused(e) { log(rule.targetName + ': the TV refused, ' + message(e)); }
  try {
    tizen.application.launch(rule.target, function () { pending.acceptedAt = Date.now(); }, refused);
  } catch (e) { refused(e); }
}

function allow(app) {
  allowed[app] = Date.now() + ALLOW_MS;
}

function takeAllowed(app) {
  var ok = allowed[app] > Date.now();
  delete allowed[app];
  return ok;
}

function decide(rule, visible) {
  var now = Date.now();
  var pending = rule.pending;

  if (visible && rule.open === false) {
    if (takeAllowed(rule.app)) {
      log(rule.name + ' opened on purpose');
    } else {
      rule.pending = { since: now, tries: 0 };
      launch(rule);
    }
  } else if (!visible && pending) {
    log(rule.name + ' -> ' + rule.targetName + ' in ' + (now - pending.since) + ' ms, tries: ' + pending.tries);
    rule.pending = null;
  } else if (visible && pending) {
    var late = pending.acceptedAt ? now - pending.acceptedAt > SETTLE_MS : now - pending.triedAt > NO_ANSWER_MS;
    if (late && pending.tries < MAX_TRIES) {
      launch(rule);
    } else if (late) {
      log(rule.name + ' stayed on screen after ' + pending.tries + ' tries');
      rule.pending = null;
    }
  }
  // An app that was already open when the rule arrived is left alone (open: null).
  rule.open = visible;
}

function tick() {
  if (busy || !rules.length) return;
  busy = true;
  var current = rules;
  var left = current.length;
  current.forEach(function (rule) {
    readRule(rule, function (visible) {
      if (visible !== null && current === rules) decide(rule, visible);
      if (--left === 0) busy = false;
    });
  });
}

// ---------- Saved choices ----------

// If the app is closed before it could send the choices, the last ones still work.
function restore() {
  var text;
  try { text = fs.readFileSync(FILE, 'utf8'); } catch (e) {
    if (e.code !== 'ENOENT') log('choices not read, ' + message(e));
    return;
  }
  try {
    if (!setRules(JSON.parse(text))) log('saved choices not usable');
  } catch (e) { log('saved choices not usable'); }
}

function save(list) {
  try {
    // A second file, so that losing power here cannot damage the choices.
    fs.writeFileSync(FILE + '.new', JSON.stringify(list));
    fs.renameSync(FILE + '.new', FILE);
  } catch (e) { log('choices not saved, ' + message(e)); }
}

// ---------- Talking to the app ----------

function isText(v) { return typeof v === 'string' && v.length > 0 && v.length < 200; }

function setRules(list) {
  if (!Array.isArray(list) || list.length > 20) return false;
  var ok = list.every(function (r) {
    return r && isText(r.app) && isText(r.name) && isText(r.target) && isText(r.targetName) &&
      r.app !== r.target && Array.isArray(r.ids) && r.ids.length < 10 && r.ids.every(isText);
  });
  if (!ok) return false;

  var old = {};
  rules.forEach(function (r) { old[r.app] = r; });
  rules = list.map(function (r) {
    var before = old[r.app];
    return {
      app: r.app, name: r.name, target: r.target, targetName: r.targetName,
      ids: r.ids.concat(r.app), tryAt: 0,
      id: before ? before.id : null,
      supported: before ? before.supported : null,
      open: before ? before.open : null,
      pending: null
    };
  });
  log('rules: ' + (rules.map(function (r) { return r.name + ' -> ' + r.targetName; }).join(', ') || 'none'));
  return true;
}

function status() {
  return {
    startedAt: startedAt,
    now: Date.now(),
    rules: rules.map(function (r) { return { app: r.app, target: r.target, supported: r.supported }; }),
    log: entries
  };
}

// Only this TV can connect (127.0.0.1). Web pages open in its browser send an http(s)
// Origin and are refused; our app is local and sends "null" or "file://".
function fromWebPage(req) {
  var origin = req.headers.origin;
  return !!origin && /^https?:/i.test(origin) && origin !== process.env.BTN_DEV_ORIGIN;
}

function handle(req, res) {
  function reply(code, body) {
    res.statusCode = code;
    res.end(JSON.stringify(body));
  }
  if (fromWebPage(req)) return reply(403, {});
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || 'null');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method === 'GET' && req.url === '/status') return reply(200, status());
  if (req.method !== 'POST') return reply(404, {});

  var text = '';
  req.setEncoding('utf8');
  req.on('data', function (d) {
    text += d;
    if (text.length > 20000) req.destroy();
  });
  req.on('end', function () {
    var body;
    try { body = JSON.parse(text); } catch (e) { return reply(400, {}); }
    if (req.url === '/rules') {
      if (!setRules(body)) return reply(400, {});
      save(body);
      return reply(200, status());
    }
    if (req.url === '/allow' && body && isText(body.app)) {
      allow(body.app);
      return reply(200, {});
    }
    reply(404, {});
  });
}

// ---------- Life cycle, called by Tizen ----------

function start() {
  if (timer) return;
  startedAt = Date.now();
  log('started, Node ' + process.version);
  restore();
  server = http.createServer(handle);
  server.on('error', function (e) { log('server: ' + message(e)); });
  server.listen(PORT, '127.0.0.1');
  timer = setInterval(tick, POLL_MS);
}

function stop() {
  clearInterval(timer);
  timer = null;
  if (server) server.close();
  server = null;
}

module.exports.onStart = start;
module.exports.onRequest = start;
module.exports.onStop = stop;
module.exports.onExit = stop;
