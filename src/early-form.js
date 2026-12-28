/* Edictum: the founding form the page comes with (docs/load-speed.md, "Ready to play sooner").
   build.py writes the form into the front page (EARLY) and this script right after it. A newcomer's game takes a while to
   download, twenty seconds on a slow phone line, and the form it brings was all they had come for. So the page has the
   form from its first paint: the visitor names the nation and picks its type of state while the game loads, and a press on
   a button before the game is in is carried out by the game. The game takes the form over as it draws its own front page:
   hmTake() reads what was typed, chosen and pressed (window.__edictum.form.take), and hmLay() draws the page round the
   field the visitor is in, which stays the same element, with its caret and the phone's keyboard.
   The region is not named: the game chooses it when the visitor has not (hmSel: the recommended one), and knows it only
   once it is in. Kept to what works everywhere the game does: no syntax newer than src/stub.js's. */
(function () {
  'use strict';
  var d = document, E = window.__edictum, box = d.getElementById('ef');
  function get(store, k) { try { return window[store].getItem(k); } catch (e) { return null; } }
  if (!E || !box) return;
  /* Newcomers only. A returning player waits on the loading screen (src/stub.js), an account the game knows is asked for
     its nation first (OWN_WAIT in the game), and the Forbidden Reach and the admins' views found nothing here. */
  var uid = get('localStorage', 'edictum.uid'), L = 'localStorage', T = 'sessionStorage';
  if (get(L, 'statehood.nation.v1') || uid && uid !== '-' || get(T, 'edictum.fr') === '1' || get(T, 'edictum.observe') || get(T, 'edictum.pview')) return;
  function id(x) { return d.getElementById('ef-' + x); }
  function each(sel, f) { Array.prototype.forEach.call(box.querySelectorAll(sel), f); }
  var form = id('form'), name = id('name'), type = id('type'), go = id('go'), note = box.parentNode.querySelector('.boot-load'), said = note && note.textContent;
  var NAMES = '__EF_NAMES__'.split(' '), idea = '', typed = false, picked = false, touched = false, want = '', done = false, at = 0;
  function text(el, s) { if (el && el.textContent !== s) el.textContent = s; }
  function show() { text(id('nm'), name.value.replace(/^\s+|\s+$/g, '') || 'Unnamed'); text(id('pre'), type.value); }
  function suggest() {
    var n; do n = NAMES[Math.floor(Math.random() * NAMES.length)]; while (n === idea && NAMES.length > 1);
    idea = name.value = n; typed = false; show();
  }
  function err(on) { id('err').hidden = !on; }
  function buttons() {
    text(go.firstChild, want === 'quick' ? 'Founding…' : 'Quick Found');
    text(go.lastChild, want === 'quick' ? 'As soon as the game is in' : 'Start playing in seconds →');
    text(id('own'), want === 'custom' ? 'Opening…' : 'Customize first');
    [go, id('own')].forEach(function (b) { if (want === 'quick' || want === 'custom' || done) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); });
  }
  function press(a) {
    touched = true;
    if (done || want === 'quick' || want === 'custom') return;
    if (a === 'quick' && name.value.replace(/^\s+|\s+$/g, '').length < 2) { err(true); name.focus(); return; }
    want = a; buttons();
    text(note, a === 'quick' ? 'The game is still loading. Your nation is founded as soon as it is in.' : a === 'custom' ? 'The game is still loading. The charter opens as soon as it is in.' : 'The game is still loading. The list of regions opens as soon as it is in.');
  }
  /* what the visitor typed waits a day for the next page, as the game keeps its own draft (DRAFT_SS, draftRestore) */
  function keep() {
    if (done || !touched) return;
    try { localStorage.setItem('statehood.draft', JSON.stringify({ reg: '', at: Date.now(), d: { name: name.value, pretitle: type.value, nmAuto: !typed } })); } catch (e) {}
  }
  suggest();
  try {
    var kept = JSON.parse(get(L, 'statehood.draft') || 'null');
    if (kept && kept.d && Date.now() - kept.at < 864e5) {
      if (typeof kept.d.name === 'string' && kept.d.name) { name.value = kept.d.name.slice(0, 40); typed = kept.d.nmAuto === false; if (!typed) idea = name.value; }
      if (typeof kept.d.pretitle === 'string') { type.value = kept.d.pretitle; if (type.selectedIndex < 0) type.value = 'Republic'; }
    }
  } catch (e) {}
  if (get(L, 'statehood.region') || /[?&]recruit=/.test(location.search)) text(id('reg'), 'your chosen region');
  show();
  form.addEventListener('submit', function (e) { if (done) return; e.preventDefault(); press('quick'); });
  form.addEventListener('input', function (e) {
    if (done) return;
    touched = true;
    if (e.target === name) { typed = true; err(false); } else if (e.target === type) picked = true;
    show();
  });
  /* the suggested name is selected as its box is entered, so that typing replaces it (as in the game) */
  name.addEventListener('focus', function () { if (done) return; touched = true; if (!typed) { try { name.select(); } catch (e) {} at = Date.now(); } });
  name.addEventListener('mouseup', function (e) { if (!done && at && Date.now() - at < 1500) e.preventDefault(); at = 0; });
  each('[data-ef]', function (b) {
    b.addEventListener('click', function () { if (done) return; if (b.getAttribute('data-ef') === 'suggest') { touched = true; err(false); suggest(); } else press(b.getAttribute('data-ef')); });
  });
  window.addEventListener('pagehide', keep);
  box.hidden = false;
  E.form = {
    /* the game is here: what the form holds, once; the form is the game's from now on */
    take: function () { if (done) return null; done = true; return { name: name.value, type: type.value, typed: typed || name.value !== idea, picked: picked, touched: touched, want: want }; },
    /* a file of the game could not be downloaded (bootError): nothing pressed here can be carried out, and what was typed is there after the reload */
    fail: function () { if (done) return; keep(); want = ''; done = true; buttons(); }
  };
})();
