// Connects motekey's screen (screen.js) to a Samsung TV. On Android this part is Java; here it is
// the object `Native`, which must be loaded before screen.js.
// The buttons themselves are the work of the background service, service/buttons.js.
// Copyright (C) 2026 Darian (@darianski143). GPL-3.0, see LICENSE.
(function () {
  'use strict';

  // The app buttons. key: the button's position in NAMES in screen.js.
  // app: its app's Tizen id, store: the TV's store number for that app.
  // words: shown when there is no icon at all.
  // Read from a Q60D and a QN90D (both 2024).
  var BUTTONS = [
    { key: 0, name: 'Netflix', app: 'org.tizen.netflix-app', store: '3201907018807' },
    { key: 1, name: 'Prime Video', app: 'org.tizen.primevideo', store: '3201910019365', words: ['prime', 'video'] },
    { key: 5, name: 'Disney+', app: 'MCmYXNxgcu.DisneyPlus', store: '3201901017640' },
    { key: 10, name: 'SWEET.TV', app: 'FyObqYlHVG.SWEETTV', store: '3201706012507' }
  ];
  // Where the TV's own menu keeps its icons, by store number. A Q60D says that Prime Video's icon
  // is in a file that does not exist, but it is here.
  var MENU_ICONS = '/opt/share/webappservice/apps_icon/all/';
  var KEYS = 11; // how many names NAMES has

  var SERVICE = 'MotekeyTz0.Service';
  var SERVICE_URL = 'http://127.0.0.1:8096';
  var PRESSES = { 37: 'left', 38: 'up', 39: 'right', 40: 'down', 13: 'ok', 10009: 'back', 27: 'back' };

  // getAppsInfo() also lists about 200 system services as visible. Store and sideloaded
  // apps have a random 10-character package id; a few built-in apps are named here.
  var STORE_PACKAGE = /^[A-Za-z0-9]{10}$/;
  var BUILT_IN = ['org.tizen.netflix-app', 'org.tizen.primevideo', 'com.samsung.tv.gallery', 'com.samsung.tv.SmartThingsApp'];

  // For a look at the screen in a computer's browser
  var SAMPLE = [
    ['org.tizen.netflix-app', 'Netflix'], ['org.tizen.primevideo', 'Prime Video'], ['MCmYXNxgcu.DisneyPlus', 'Disney+'],
    ['FyObqYlHVG.SWEETTV', 'SWEET.TV'], ['IkWsFHtOY9.Stremio', 'Stremio'], ['rJeHak5zRg.Spotify', 'Spotify'],
    ['9Ur5IzDKqV.TizenYouTube', 'YouTube'], ['com.samsung.tv.gallery', 'Gallery'], ['Sample0001.A', 'Plex'],
    ['Sample0002.A', 'Twitch'], ['Sample0003.A', 'An app with a very long name that does not fit']
  ].map(function (a) { return { id: a[0], name: a[1], icon: '' }; });

  var onTv = typeof window.tizen !== 'undefined' && !!window.tizen.application;
  var apps = [];
  var syncing = 0;

  // ---------- Saved on the TV ----------

  function read(name, otherwise) {
    try {
      var v = JSON.parse(localStorage.getItem(name));
      return v === null ? otherwise : v;
    } catch (e) { return otherwise; }
  }

  function save(name, value) {
    try { localStorage.setItem(name, JSON.stringify(value)); } catch (e) { /* storage unavailable */ }
  }

  var choices = read('choices', {}); // app id of the button -> app id it opens instead
  var names = read('names', {});     // names of the chosen apps, for when one is uninstalled

  // ---------- Apps ----------

  function find(id) {
    for (var i = 0; i < apps.length; i++) if (apps[i].id === id) return apps[i];
    return null;
  }

  function listApps() {
    if (!onTv) return Promise.resolve(SAMPLE);
    return new Promise(function (resolve, reject) {
      var own = tizen.application.getCurrentApplication().appInfo.packageId;
      tizen.application.getAppsInfo(function (infos) {
        var seen = {};
        resolve(infos.filter(function (a) {
          if (!a.show || a.packageId === own || seen[a.packageId]) return false;
          if (!STORE_PACKAGE.test(a.packageId) && BUILT_IN.indexOf(a.id) === -1) return false;
          seen[a.packageId] = true;
          return true;
        }).map(function (a) { return { id: a.id, name: a.name, icon: a.iconPath || '' }; }));
      }, reject);
    });
  }

  // Reads the apps and tells the screen about them and about the saved choices.
  function load(tries) {
    listApps().then(function (list) {
      apps = list;
      tell();
      sync();
    }, function () {
      if (tries < 3) return setTimeout(load, 1000, tries + 1);
      tell(); // the screen waits for this before it opens
      motekey.power('off');
    });
  }

  function tell() {
    var saved = [];
    for (var k = 0; k < KEYS; k++) saved.push({ pkg: null });
    BUTTONS.forEach(function (b) {
      var to = choices[b.app];
      if (to) saved[b.key] = { pkg: to, label: names[to] };
    });
    motekey.apps(apps.map(function (a) { return { pkg: a.id, label: a.name, stamp: 0 }; }));
    motekey.buttons(saved);
    motekey.absent(BUTTONS.filter(function (b) { return !find(b.app); }).map(function (b) { return b.key; }));
    motekey.remote(null); // the TV does not say which remote it has
  }

  // ---------- Background service ----------

  function send() {
    var rules = BUTTONS.filter(function (b) {
      var to = choices[b.app];
      return to && to !== b.app && find(b.app) && find(to);
    }).map(function (b) {
      var to = find(choices[b.app]);
      return { app: b.app, name: b.name, ids: [b.store], target: to.id, targetName: to.name };
    });
    return new Promise(function (resolve, reject) {
      var x = new XMLHttpRequest();
      x.open('POST', SERVICE_URL + '/rules');
      x.timeout = 2000;
      x.onload = function () { if (x.status === 200) resolve(); else reject(new Error('HTTP ' + x.status)); };
      x.onerror = x.ontimeout = function () { reject(new Error('no answer')); };
      x.send(JSON.stringify(rules));
    });
  }

  function startService(done, failed) {
    if (!onTv) return;
    try {
      tizen.application.launchAppControl(
        new tizen.ApplicationControl('http://tizen.org/appcontrol/operation/service'), SERVICE, done, failed);
    } catch (e) { failed(); }
  }

  // Starts the service if needed and gives it the choices. It needs a moment to come up.
  function sync() {
    if (!onTv) return;
    var mine = ++syncing;
    var tries = 0;
    function attempt() {
      send().then(function () {
        if (mine === syncing) motekey.power('on');
      }, function () {
        if (mine !== syncing) return; // a newer one took over
        if (++tries < 20) setTimeout(attempt, 500);
        else motekey.power('off');
      });
    }
    startService(attempt, function () { motekey.power('off'); });
  }

  // ---------- What the screen calls ----------

  window.Native = {
    start: function () {
      return JSON.stringify({
        first: !read('welcomed', false), remote: read('remote', true), turn: read('turn', 0),
        model: 'Samsung', look: read('look', ''),
        version: onTv && tizen.application.getCurrentApplication().appInfo.version || 'preview'
      });
    },
    ready: function () {
      startService(function () {}, function () {}); // at once: it has the last choices, even if motekey is closed right away
      load(1);
    },
    set: function (key, app, name) {
      BUTTONS.forEach(function (b) {
        if (b.key !== key) return;
        if (app) { choices[b.app] = app; names[app] = name || app; } else delete choices[b.app];
      });
      save('choices', choices);
      save('names', names);
      sync();
    },
    // The app that a button opens by itself, if it is installed
    own: function (key) {
      for (var i = 0; i < BUTTONS.length; i++) if (BUTTONS[i].key === key && find(BUTTONS[i].app)) return BUTTONS[i].app;
      return null;
    },
    words: function (id) {
      for (var i = 0; i < BUTTONS.length; i++) if (BUTTONS[i].app === id) return BUTTONS[i].words || null;
      return null;
    },
    // After an icon failed to load: another one to try, or null
    otherIcon: function (id, failed) {
      var a = find(id);
      BUTTONS.forEach(function (b) {
        if (a && b.app === id && a.icon === failed && !a.menuIcon) a.icon = a.menuIcon = MENU_ICONS + b.store + '/304x304.png';
      });
      return a && a.icon !== failed ? a.icon : null;
    },
    icon: function (id) { var a = find(id); return a ? a.icon : ''; },
    welcomed: function () { save('welcomed', true); },
    turn: function (n) { save('turn', n); },
    showRemote: function (on) { save('remote', on); },
    look: function (name) { save('look', name); },
    model: function () { /* always the Samsung remote */ },
    settings: sync,
    leave: function () { if (onTv) tizen.application.getCurrentApplication().exit(); },
    // Updates are hidden on the screen: a package has to be signed for each TV.
    check: function () {}, install: function () {}, notes: function () {}
  };

  // ---------- Remote ----------

  // Buttons that only light up on the drawn remote: the TV's name for the key -> the button in screen.js.
  // The TV keeps the 123 button to itself, but the digits and colours chosen on its number pad may arrive.
  var LIGHTS = {
    MediaPlayPause: 'play', MediaPlay: 'play', MediaPause: 'play', ChannelUp: 'next', ChannelDown: 'previous',
    Extra: 'numbers', ColorF0Red: 'numbers', ColorF1Green: 'numbers', ColorF2Yellow: 'numbers', ColorF3Blue: 'numbers'
  };
  for (var digit = 0; digit < 10; digit++) LIGHTS[digit] = 'numbers';
  var lights = {}; // the same, by key code

  function listen() {
    try {
      tizen.tvinputdevice.getSupportedKeys().forEach(function (k) {
        if (!LIGHTS[k.name]) return;
        lights[k.code] = LIGHTS[k.name];
        try { tizen.tvinputdevice.registerKey(k.name); } catch (e) { /* the TV keeps this one */ }
      });
    } catch (e) { /* no such keys on this TV */ }
    // Taking the volume keys would stop them from working, so watch the volume instead.
    try {
      var audio = tizen.tvaudiocontrol;
      var last = audio.getVolume();
      audio.setVolumeChangeListener(function (now) {
        if (now !== last) motekey.light(now > last ? 'louder' : 'quieter');
        last = now;
      });
      // The TV does not report mute, so ask.
      var muted = audio.isMute();
      setInterval(function () {
        if (document.visibilityState !== 'visible' || audio.isMute() === muted) return;
        muted = !muted;
        motekey.light('mute');
      }, 250);
    } catch (e) { /* the volume cannot be read */ }
  }
  if (onTv) listen();

  // The microphone button sends no key, but the TV's assistant takes the focus while motekey stays
  // on screen. Home and the app buttons hide motekey at once, within 0.1 s on a Q60D.
  var assistant;
  window.addEventListener('blur', function () {
    clearTimeout(assistant);
    assistant = setTimeout(function () {
      if (document.visibilityState === 'visible') motekey.light('assist');
    }, 200);
  });
  window.addEventListener('focus', function () { clearTimeout(assistant); });

  document.addEventListener('keydown', function (e) {
    var k = PRESSES[e.keyCode];
    if (!k && lights[e.keyCode] && !e.repeat) motekey.light(lights[e.keyCode]);
    if (!k) return;
    e.preventDefault();
    if (e.repeat && (k === 'ok' || k === 'back')) return;
    motekey.press(k);
  });

  // Back from another app: something may have been installed, or the service stopped.
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && window.motekey) load(1);
  });
})();
