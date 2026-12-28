/* Edictum: the runtime stub. build.py inlines this at the top of <head>, before the game.
   The game expects window.claude.use(name) to exist when its own script runs. Here use() waits
   on a promise that src/shim.js settles once Firebase is up (or settles with null for
   browser-only mode). It never rejects. */
(function () {
  'use strict';
  var settled = false, resolveApi;
  var ready = new Promise(function (r) { resolveApi = r; });
  /* why: when there is no api, the reason the game plays in this browser only (off and why on window.__edictum, which
     the game reads before it lets anyone settle or claim land: game/edictum.html, landWait) */
  function settle(api, why) {
    if (settled) return false;
    settled = true;
    var E = window.__edictum;
    if (E) { E.state = 'done'; if (!api) { E.off = true; if (!E.why) E.why = why || 'start-up did not finish'; } }
    resolveApi(api || null);
    return true;
  }
  var root = document.documentElement, hostTheme = root.getAttribute('data-theme');
  // Paint the saved theme before the stylesheet/game arrives, rather than flashing the system theme.
  try { var theme = localStorage.getItem('statehood.theme'); if (theme === 'light' || theme === 'dark') root.setAttribute('data-theme', theme); } catch (e) {}
  /* While this class is on, the front page's "Loading the game…" line stays hidden, so a quick start does not flash it
     (build.py's first <style>). Never the loading screen itself: game.js holds the page's one thread, and this timer
     with it, so a screen that waited for the timer was often not painted until the game had drawn (26 Dec 2026). */
  root.classList.add('ed-boot-pending');
  var bootTimer = setTimeout(function () { root.classList.remove('ed-boot-pending'); }, 350);
  function painted() { clearTimeout(bootTimer); root.classList.remove('ed-boot-pending'); }
  var bootFailed = false;
  function bootError() {
    if (bootFailed) return;
    bootFailed = true;
    painted();
    var F = window.__edictum && window.__edictum.form; /* the founding form the page came with (src/early-form.js) */
    if (F) F.fail();
    document.querySelectorAll('.boot-load').forEach(function (p) { p.textContent = 'The game files could not be downloaded. Reload the page to try again.'; p.setAttribute('role', 'alert'); });
  }
  /* The early reads below (the kept rivers and computer nations' laws from IndexedDB, the last visit's typefaces): each
     holds the game's own script back until it is done (hold() gives the function that lets go), and early(f) calls f
     once none is left. build.py's loader adds game.js and the adapter through it, capped (game_loader's EARLY_MS), so a
     returning page whose scripts all come from the browser's cache no longer starts the game before they are in: it
     made its rivers again, about half a second on a phone, and laid its first page out again as the faces came. */
  var held = 0, waits = [];
  function hold() {
    var done = false;held++;
    return function () { if (done) return; done = true; if (--held === 0) { var w = waits;waits = [];w.forEach(function (f) { try { f(); } catch (e) {} }); } };
  }
  function early(f) { if (held) waits.push(f); else f(); }
  window.__edictum = { settle: settle, ready: ready, started: false, hostTheme: hostTheme, painted: painted, bootError: bootError, early: early, state: 'wait', off: false, why: '' };
  /* Firebase's configuration (a few hundred bytes, which Hosting serves), asked for now rather than by src/shim.js once
     the game has run: signing in waited a round trip for it (22 Dec 2026). The shim takes it (fetchConfig) and asks again
     itself should this fail. Not where a page hands its own configuration over (the tests). */
  if (!window.EDICTUM_FIREBASE_CONFIG) try {
    var config = fetch('/__/firebase/init.json', { credentials: 'same-origin', cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; });
    config.catch(function () {});
    window.__edictum.config = config;
  } catch (e) {}
  /* The festive logos: on these days of every year, by the player's own clock, the wordmark is a picture
     (src/logo/<name>-<light|dark>.webp, which build.py serves as /logo/…; the styles beside .wordmark in
     game/edictum.html read data-fest on <html>): Christmas from 1 to 26 December, the New Year on 31 December and
     1 January, Valentine's Day on 14 February, the United States' Independence Day on 4 July, Mexico's on 15 and
     16 September (the Grito on the night of the 15th). The picture for this page's theme is asked for now, so it is in
     by the time the stylesheet wants it; an open tab looks at the date again when it comes back into view, and just
     after midnight. */
  function festOn(d) {
    var m = d.getMonth() + 1, day = d.getDate();
    if (m === 12 && day <= 26) return 'christmas';
    if ((m === 12 && day === 31) || (m === 1 && day === 1)) return 'newyear';
    if (m === 2 && day === 14) return 'valentine';
    if (m === 7 && day === 4) return 'independence';
    if (m === 9 && (day === 15 || day === 16)) return 'mexico';
    return '';
  }
  var festTimer = 0;
  function fest() {
    var now = new Date(), k = festOn(now);
    if (k !== (root.getAttribute('data-fest') || '')) {
      if (k) {
        root.setAttribute('data-fest', k);
        try {
          var t = root.getAttribute('data-theme'), dark = t ? t === 'dark' : !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
          new Image().src = '/logo/' + k + (dark ? '-dark' : '-light') + '.webp';
        } catch (e) {}
      } else root.removeAttribute('data-fest');
    }
    clearTimeout(festTimer);
    festTimer = setTimeout(fest, new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now + 1000);
  }
  window.__edictum.festOn = festOn;
  try {
    fest();
    document.addEventListener('visibilitychange', function () { if (!document.hidden) fest(); });
  } catch (e) {}
  window.claude = Object.freeze({
    use: function (name) {
      return ready.then(function (api) {
        try { return api ? api.use(String(name)) : null; } catch (e) { return null; }
      });
    }
  });
  /* A returning player (a nation saved in this browser) waits on the plain loading screen rather than
     the top of the front page that build.py puts there for newcomers. */
  var back = false;
  try { if (localStorage.getItem('statehood.nation.v1')) { back = true; document.documentElement.classList.add('ed-back'); } } catch (e) {}
  /* The region's river network, which the game keeps in this browser once it has made it (game/edictum.html, rvStore),
     read now, while the game's scripts download: the game takes it if it is this page's (rvCached) instead of making it
     before the first page shows, about half a second on a phone. The database and its store are the game's own (rlfDB:
     edictum-cache, version 1, kv); a copy that comes after the game has made its own is dropped (rvDone). */
  /* The computer nations' laws as the last page worked them out (game: npcKeep, 2026-12-12-npc-laws-kept.js), from the
     same store, under the region the game names (edictum.npc): the game takes them up if they are this page's
     (npcKeptTake) instead of replaying every day since the start, at its first call; a copy that comes later is dropped
     (npcDone). Read for anyone who has them: the founding page replays the laws too. */
  try {
    var rvReg = back && localStorage.getItem('edictum.rv'), npcReg = localStorage.getItem('edictum.npc');
    if ((rvReg || npcReg) && window.indexedDB) {
      var dbDone = hold(), rq = indexedDB.open('edictum-cache', 1);
      rq.onupgradeneeded = function () { rq.result.createObjectStore('kv'); };
      rq.onerror = rq.onblocked = dbDone;
      rq.onsuccess = function () {
        try {
          var tx = rq.result.transaction('kv'), kv = tx.objectStore('kv');
          tx.oncomplete = tx.onerror = tx.onabort = dbDone;
          if (rvReg) {
            var g = kv.get('rv:' + rvReg);
            g.onsuccess = function () { var E = window.__edictum; if (g.result && E && !E.rvDone) E.rv = g.result; };
          }
          if (npcReg) {
            var h = kv.get('npc:' + npcReg);
            h.onsuccess = function () { var E = window.__edictum; if (h.result && E && !E.npcDone) E.npc = h.result; };
          }
        } catch (e) { dbDone(); }
      };
    }
  } catch (e) { if (dbDone) dbDone(); }
  /* The typefaces the last visit's first page used beyond the two build.py preloads (the figures' IBM Plex Mono, the
     edicts' Cinzel…), which the game notes once that page has settled (edictum.fonts): asked for from the browser's cache
     once the front page has painted, so the first page is laid out with them, rather than laid out again when they arrive
     (about a third of a second on a phone). Not on a line the browser reckons slow, as with build.py's preloads. */
  try {
    var fl = back && JSON.parse(localStorage.getItem('edictum.fonts') || 'null'), cn = navigator.connection;
    if (Array.isArray(fl) && fl.length && document.fonts && document.fonts.load && !(cn && (cn.saveData || /^(slow-2g|2g|3g)$/.test(cn.effectiveType)))) {
      var fontsIn = hold(), fonts = function () {
        var all = [];
        fl.slice(0, 12).forEach(function (d) { if (typeof d === 'string' && d.length < 80) { try { all.push(document.fonts.load(d).catch(function () {})); } catch (e) {} } });
        Promise.all(all).then(fontsIn, fontsIn);
      };
      document.addEventListener('DOMContentLoaded', function () {
        if (window.requestAnimationFrame && !document.hidden) requestAnimationFrame(function () { setTimeout(fonts, 0); }); else fonts();
      });
    }
  } catch (e) {}
  /* Safety nets: if the shim never ran, or start-up hangs, the game plays in this browser only. */
  /* (build.py adds the game's scripts after the first frame, or at the latest on load, and marks them `loading`:
     scripts added before load hold it back, so by then the shim has run; the check waits a moment for that) */
  window.addEventListener('load', function () { setTimeout(function () { if (!window.__edictum.started && !window.__edictum.loading) settle(null, 'the game scripts did not start'); }, 0); });
  /* 60 s: a phone on a slow connection needs more than the 30 it once had (the scripts, then Firebase's own waits of up
     to 10 + 15 s for a sign-in): past it, the game had begun on its own and stayed there for the visit (2026-11-12).
     A start that finishes later still reloads into the region (src/shim.js, lateOnline). */
  setTimeout(function () { settle(null, 'start-up took too long'); }, 60000);
})();
