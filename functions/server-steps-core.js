/* Steps kept on the server (docs/server-pages.md, Steps): the pure rules of what a nation may start, when it is done, what
   it costs and what it may do with it, once it has reached the pages kept on the server. What the steps are, and every
   price, time and figure, is in the pack's rules (functions/server-pages.js), never here. functions/server-steps.js reads
   and writes; test/server-steps.test.mjs tries these with a stand-in.

   The pack's rules, as far as this file reads them:
     tracks  {a: [ids in order], ...}   one study at a time in each track
     ahead   how many of a track's steps are open at a time, in order
     steps   {id: {rc, m?, ms, first?, last?, parts?, again?, add?, fx?, use?}}
               rc     Research Credits, paid whole when the study starts
               m      materials [goods, timber, iron], handed in before it starts, in as many goes as one likes
               ms     how long the study takes
               first  open alone, before the rest of its track
               last   open only once the rest of its track is done
               parts  a step built in so many studies, each at that price and time
               again  a step studied again and again, add credits dearer each time; its figures (fx) are given once for each time
               fx     {hook: figure}: what the game does once it is done; the hooks are the game's, by plain names
               mark   1 or 'stay': it stands on the map, on the hex its use chose (functions/region-marks-core.js)
               once   {figure: points}: what the nation's own figures gain when it is done, and never again
               use    {every?, kind?, as?, early?}: once done, it may be used, once in every so many ms, naming a choice of that
                      kind (ST_KINDS), kept under the hook as; early: it may be used, or must be, before the study.
                      For a law (kind 'law') not lists those that may not be chosen.
                      A row of places (kind 'row') has rest (ms before the same place is filled again) and gain {figure: points}
                      for every place that was ever filled; it has as many places as fx says for its hook.
                      A place on the map (kind 'hex') may ask a look, one of the words sh, and a name of nm [fewest, most]
                      letters; must: it is chosen before the first study.
                      A time (kind 'span') lasts over ms, for the nation's whole region, one at a time there
                      A voyage (kind 'trip') is home after over ms, one at a time. The server throws a die of twenty: dc or
                      more brings one of the of finds, never the same one twice and the last one last; a throw that brings
                      none adds up to the next. gain {figure: points} is for all of them together
               adds   {to: hook, at: [[count, figure], ...], days}: other nations, at least so many days old, may each add one
                      to its mark, once (functions/region-marks.js); from each count on, the hook has that figure

   A nation's state (srvPgOf/{uid}), written by the server alone:
     f    when the nation was founded: another nation of the same player starts with nothing
     d    {id: when it was done}
     q    {track: {id, s, e}}: the studies under way
     m    {id: [goods, timber, iron]}: handed in for a study not yet started
     k    {id: parts done}, n {id: times done}, for the steps with parts or again
     u    {id: when it was last used}, c {hook: the choice made}
     o    when its player first opened the pages
     x    {id: how many others added one to its mark}
     z    {id: [the throw, the find it brings if it is enough]}: told to the page once it is home
     a    {id: the answer noted for it}, g the credits those answers gave in all (nrp.zg notes what the record has counted)
     sp   credits spent on all of it. The saved record notes how much of that its research has counted (nrp.zs) */
const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const whole = v => Number.isSafeInteger(v) && v >= 0;
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
export const ST_ID = /^[a-z][0-9]{1,2}$/, ST_MATS = ['goods', 'timber', 'iron'];
const HOOK = /^[a-z][A-Za-z0-9]{0,15}$/, YEAR = 365 * 86400000;
const ROW_MAX = 12, gains = g => obj(g) && Object.keys(g).length > 0 && Object.entries(g).every(([k, v]) => /^[a-z]{2,8}$/.test(k) && whole(v) && v >= 1 && v <= 10);
/* the kinds of choice a step may ask, and what each looks like. A kind that needs more than its look (a place, a name)
   is settled by its own file, which takes it out of here */
export const ST_KINDS = {
  track: v => typeof v === 'string' && /^[tgwxcs]$/.test(v),
  law: v => typeof v === 'string' && /^[A-Za-z][A-Za-z0-9]{1,39}$/.test(v),
  /* a piece of work of its own, {k: kind, id, t: when}: t is put there by the server */
  /* off or on (0, 1) */
  flag: v => v === 0 || v === 1,
  /* one of the nation's own cities, {id, r: region}, and a row of places filled one by one, [{t, x, p, at} | null]: what was
     asked for is made into one by functions/step-picks.js */
  city: v => obj(v) && typeof v.id === 'string' && v.id.length > 0 && v.id.length <= 60 && typeof v.r === 'string',
  row: v => Array.isArray(v) && v.length > 0 && v.length <= ROW_MAX && v.every(x => x === null || obj(x) && x.at > 0),
  job: v => obj(v) && typeof v.k === 'string' && /^[a-z]{1,3}$/.test(v.k) && typeof v.id === 'string' && v.id.length <= 200 && v.t > 0,
  /* a place on the map, {c: hex, r: region, t: since}: what was asked for is made into one by functions/region-marks.js */
  hex: v => obj(v) && Number.isInteger(v.c) && v.c >= 0 && typeof v.r === 'string',
  /* a time for the whole region, {a: from, b: until, r: region}: the server's to say, by the same file */
  span: v => obj(v) && v.a > 0 && v.b > v.a && typeof v.r === 'string'
};
/* a voyage, {a: left, b: home, got: the finds so far, m: throws since the last find, w: 1 once it is home, l: what the last one
   threw and brought, {t, r, m, i: which find or -1}}: made by step-picks.js tripPick, and settled here (stHome) */
ST_KINDS.trip = v => obj(v) && v.a > 0 && v.b > v.a && Array.isArray(v.got) && v.got.length < FINDS_MAX && v.got.every(whole);
const FINDS_MAX = 24, isTrip = s => !!s && !!s.use && s.use.kind === 'trip';
const LOOK = /^[a-z]{2,12}$/;
/* what a place on the map, or a time, asks besides, well formed */
const placeOk = u => u.kind === 'hex'
  ? (u.sh === undefined || Array.isArray(u.sh) && u.sh.length > 0 && u.sh.length <= 12 && u.sh.every(k => typeof k === 'string' && LOOK.test(k)))
    && (u.nm === undefined || Array.isArray(u.nm) && u.nm.length === 2 && u.nm.every(whole) && u.nm[0] >= 1 && u.nm[1] >= u.nm[0] && u.nm[1] <= 60) && (u.must === undefined || u.early)
  : u.sh === undefined && u.nm === undefined && u.must === undefined;
const addsOk = s => obj(s.adds) && s.mark === 1 && HOOK.test(s.adds.to) && whole(s.adds.days) && s.adds.days <= 365 && Array.isArray(s.adds.at) && s.adds.at.length > 0 && s.adds.at.length <= 12
  && s.adds.at.every((x, i, l) => Array.isArray(x) && x.length === 2 && whole(x[0]) && x[0] >= 1 && Number.isFinite(x[1]) && (!i || x[0] > l[i - 1][0]));
/* the figure a mark has by what others added to it */
export const stAdds = (s, n) => s.adds ? s.adds.at.reduce((v, [k, f]) => n >= k ? f : v, 0) : 0;
/* a pack's words for the hooks a nation has (near[hook].w): they travel with its record, so its neighbours' pages know
   what to call them (functions/region-marks-core.js has those of what stands on the map) */
const words = (near, h) => near && obj(near[h]) && near[h].w !== undefined ? near[h].w : undefined;

/* what is wrong with a pack's rules, in words, or '' */
export function stRulesErr(r, kinds = Object.keys(ST_KINDS)) {
  if (!obj(r)) return 'The pack has no rules.';
  if (!obj(r.tracks) || !obj(r.steps) || !whole(r.ahead) || r.ahead < 1) return 'The pack’s rules lack tracks, steps or how many are open.';
  const ids = [];
  for (const [k, l] of Object.entries(r.tracks)) { if (!/^[a-z]$/.test(k) || !Array.isArray(l) || !l.length || l.length > 40) return 'A track of the rules is wrong: ' + String(k).slice(0, 10) + '.'; ids.push(...l); }
  if (new Set(ids).size !== ids.length || ids.some(id => typeof id !== 'string' || !ST_ID.test(id) || !obj(r.steps[id]))) return 'The tracks and the steps do not match.';
  if (Object.keys(r.steps).length !== ids.length) return 'A step is in no track.';
  for (const id of ids) {
    const s = r.steps[id];
    if (!whole(s.rc) || !whole(s.ms) || s.ms < 1 || s.ms > YEAR) return `Step ${id} lacks a price or a time.`;
    if (s.m !== undefined && !(Array.isArray(s.m) && s.m.length === ST_MATS.length && s.m.every(whole))) return `Step ${id} has wrong materials.`;
    if (s.parts !== undefined && !(whole(s.parts) && s.parts >= 2 && s.parts <= 99)) return `Step ${id} has a wrong number of parts.`;
    if (s.add !== undefined && !(whole(s.add) && s.again)) return `Step ${id} grows dearer but is not studied again.`;
    if (s.parts && s.again) return `Step ${id} cannot have parts and be studied again.`;
    if (s.note !== undefined && !(Array.isArray(s.note) && s.note.length && s.note.length <= 4 && s.note.every(v => whole(v) && v <= 5000))) return `Step ${id} has wrong credits for its answers.`;
    if (s.mark !== undefined && !((s.mark === 1 || s.mark === 'stay') && s.use && s.use.kind === 'hex')) return `Step ${id} has a mark but no place for it.`;
    if (s.adds !== undefined && !addsOk(s)) return `Step ${id} has a wrong rule for what others add.`;
    if (s.once !== undefined && !gains(s.once)) return `Step ${id} has wrong gains.`;
    if (s.fx !== undefined && !(obj(s.fx) && Object.entries(s.fx).every(([h, v]) => HOOK.test(h) && Number.isFinite(v)))) return `Step ${id} has a wrong effect.`;
    if (s.use !== undefined) {
      const u = s.use;
      if (!obj(u) || (u.every !== undefined && !(whole(u.every) && u.every <= 2 * YEAR))) return `Step ${id} has a wrong wait.`;
      if ((u.kind === undefined) !== (u.as === undefined) || (u.kind !== undefined && !(kinds.includes(u.kind) && HOOK.test(u.as)))) return `Step ${id} asks for a choice this build does not know.`;
      if (u.not !== undefined && !(u.kind === 'law' && Array.isArray(u.not) && u.not.length <= 40 && u.not.every(k => ST_KINDS.law(k)))) return `Step ${id} leaves out what is no law.`;
      if (!placeOk(u)) return `Step ${id} asks a wrong place.`;
      if (u.kind === 'span' ? !(whole(u.over) && u.over >= 1 && u.over <= 30 * 86400000 && s.fx && Number.isFinite(s.fx[u.as])) : u.over !== undefined && u.kind !== 'trip') return `Step ${id} has a wrong time.`;
      if (u.kind === 'trip' ? !(whole(u.over) && u.over >= 1 && u.over <= 30 * 86400000 && whole(u.of) && u.of >= 2 && u.of <= FINDS_MAX && whole(u.dc) && u.dc >= 1 && u.dc <= 20 && whole(u.up) && u.up <= 20 && (u.gain === undefined || gains(u.gain)) && s.fx && s.fx[u.as] > 0) : u.of !== undefined || u.dc !== undefined || u.up !== undefined) return `Step ${id} has a wrong voyage.`;
      if (u.kind === 'row' ? !(whole(u.rest) && u.rest <= YEAR && (u.gain === undefined || gains(u.gain)) && s.fx && s.fx[u.as] >= 1 && s.fx[u.as] <= ROW_MAX) : u.rest !== undefined || u.gain !== undefined && u.kind !== 'trip') return `Step ${id} has a wrong row.`;
    }
  }
  return '';
}
export const stTrack = (R, id) => Object.keys(R.tracks).find(k => R.tracks[k].includes(id)) || '';

/* a state read from the store, for the nation founded at f: well formed, or a new one */
export function stClean(s, f) {
  const o = { f, d: {}, q: {}, m: {}, k: {}, n: {}, u: {}, c: {}, x: {}, a: {}, z: {}, g: 0, sp: 0 };
  if (!obj(s) || !(f > 0) || s.f !== f) return o;
  const each = (v, fn) => { for (const [k, x] of Object.entries(obj(v) ? v : {})) fn(k, x); };
  for (const w of ['d', 'u']) each(s[w], (id, t) => { if (ST_ID.test(id) && t > 0) o[w][id] = t; });
  for (const w of ['k', 'n', 'x']) each(s[w], (id, v) => { if (ST_ID.test(id) && whole(v) && v > 0) o[w][id] = v; });
  each(s.q, (k, e) => { if (/^[a-z]$/.test(k) && obj(e) && ST_ID.test(e.id) && e.s > 0 && e.e >= e.s) o.q[k] = { id: e.id, s: e.s, e: e.e }; });
  each(s.m, (id, a) => { if (ST_ID.test(id) && Array.isArray(a) && a.length === ST_MATS.length && a.every(whole)) o.m[id] = a.slice(); });
  each(s.c, (h, v) => { if (HOOK.test(h) && v !== null && v !== undefined) o.c[h] = v; });
  each(s.a, (id, v) => { if (ST_ID.test(id) && whole(v)) o.a[id] = v; });
  each(s.z, (id, v) => { if (ST_ID.test(id) && Array.isArray(v) && v.length === 2 && v.every(whole)) o.z[id] = v.slice(); });
  o.g = whole(s.g) ? s.g : 0;
  if (s.o > 0) o.o = s.o;
  o.sp = whole(s.sp) ? s.sp : 0;
  return o;
}
/* the studies whose time has come are done (st changed in place). → the ids finished, in order */
export function stDue(R, st, now) {
  const done = [];
  for (const [k, e] of Object.entries(st.q)) {
    if (e.e > now) continue;
    const s = own(R.steps, e.id) ? R.steps[e.id] : null;
    delete st.q[k];
    if (!s) continue;
    if (s.parts) { st.k[e.id] = Math.min(s.parts, (st.k[e.id] || 0) + 1); if (st.k[e.id] >= s.parts && !st.d[e.id]) st.d[e.id] = e.e; }
    else { if (s.again) st.n[e.id] = (st.n[e.id] || 0) + 1; if (!st.d[e.id]) st.d[e.id] = e.e; }
    done.push([e.e, e.id]);
  }
  stHome(R, st, now);
  return done.sort((a, b) => a[0] - b[0]).map(x => x[1]);
}
/* the voyages whose time has come are home, with what the die brought (st changed in place) */
export function stHome(R, st, now) {
  for (const [id, z] of Object.entries(st.z)) {
    const s = own(R.steps, id) ? R.steps[id] : null, c = isTrip(s) ? st.c[s.use.as] : null;
    if (!obj(c)) { delete st.z[id]; continue; }
    if (c.b > now) continue;
    const u = s.use, m = whole(c.m) ? c.m : 0, i = z[0] + m * u.up >= u.dc && z[1] < u.of && !c.got.includes(z[1]) ? z[1] : -1;
    delete st.z[id];
    st.c[u.as] = { a: c.a, b: c.b, got: i < 0 ? c.got : [...c.got, i], m: i < 0 ? m + 1 : 0, w: 1, l: { t: c.b, r: z[0], m: m * u.up, i } };
  }
}
/* the steps of a track that may be started or handed materials now, in order: not the one being studied */
export function stOpen(R, st, k) {
  const l = R.tracks[k] || [], left = l.filter(id => !st.d[id]), first = left.find(id => R.steps[id].first), rest = left.filter(id => !R.steps[id].last);
  const at = first ? [first] : rest.length ? rest.slice(0, R.ahead) : left.length ? left.slice(0, 1) : l.filter(id => R.steps[id].again);
  const q = st.q[k];
  /* the ones in study keep their place in the row, so nothing further opens because one is under way */
  return at.filter(id => !q || q.id !== id);
}
/* what the next study of a step costs */
export const stPrice = (R, st, id) => { const s = R.steps[id]; return { rc: s.rc + (s.again ? (s.add || 0) * (st.n[id] || 0) : 0), m: s.m ? s.m.slice() : null, ms: s.ms }; };
/* materials handed in for a step: no more than it still asks. → what was taken, or null when it asks none now */
export function stGive(R, st, id, m) {
  const k = stTrack(R, id), s = k && R.steps[id];
  if (!s || !s.m || !stOpen(R, st, k).includes(id) || !Array.isArray(m) || m.length !== ST_MATS.length || !m.every(whole)) return null;
  const have = st.m[id] || [0, 0, 0], took = m.map((v, i) => Math.min(v, Math.max(0, s.m[i] - have[i])));
  if (!took.some(v => v > 0)) return null;
  st.m[id] = have.map((v, i) => v + took[i]);
  return took;
}
/* a study begun: why not ('open', 'busy', 'place', 'materials', 'credits'), or '' and st holds it. credits: what the nation has
   left; span: the caller's own region's time in real time (functions/forbidden.js callerMs) */
export function stStart(R, st, id, credits, now, span = ms => ms) {
  const k = stTrack(R, id);
  if (!k) return 'open';
  if (st.q[k]) return 'busy';
  if (!stOpen(R, st, k).includes(id)) return 'open';
  const p = stPrice(R, st, id), have = st.m[id] || [0, 0, 0], u = R.steps[id].use;
  if (u && u.must && !own(st.c, u.as)) return 'place';
  if (p.m && p.m.some((v, i) => have[i] < v)) return 'materials';
  if (!(credits + 1e-6 >= p.rc)) return 'credits';
  delete st.m[id];
  st.q[k] = { id, s: now, e: now + span(p.ms) }; st.sp += p.rc;
  return '';
}
/* a finished step used, with the choice it asks: why not ('open', 'wait', 'choice', 'same'), or '' and st holds it */
export function stUse(R, st, id, choice, now, span = ms => ms) {
  const s = stTrack(R, id) && R.steps[id], u = s && s.use;
  if (!u || !(st.d[id] || u.early && (stOpen(R, st, stTrack(R, id)).includes(id) || st.k[id]))) return 'open';
  if (stNext(R, st, id, span) > now) return 'wait';
  if (u.kind) {
    if (!own(ST_KINDS, u.kind) || !ST_KINDS[u.kind](choice)) return 'choice';
    if (JSON.stringify(st.c[u.as]) === JSON.stringify(choice)) return 'same';
    st.c[u.as] = choice;
  }
  st.u[id] = now;
  return '';
}
/* has a voyage brought all there is? */
const tripFull = (s, c) => isTrip(s) && obj(c) && Array.isArray(c.got) && c.got.length >= s.use.of;
/* the words of its finds, of those it has alone, in their order; those of the whole (all) once there is no more to find */
function tripWords(s, c, x) {
  const { f, all, ...o } = x, l = Array.isArray(f) ? f : [];
  return { ...o, f: (c.got || []).map(i => l[i]).filter(obj), ...(tripFull(s, c) && obj(all) ? all : {}) };
}
/* what a nation answered to what the finished steps of a track brought, noted once: why not ('open', 'choice', 'same'), or ''
   and st holds it, with the credits that answer gives (note: one figure an answer). What the track's third finished step
   brings is noted under its third step, whichever was finished third */
export function stNote(R, st, id, o) {
  const s = stTrack(R, id) && R.steps[id];
  if (!s || !s.note) return 'open';
  const l = R.tracks[stTrack(R, id)]; if (l.filter(x => st.d[x]).length <= l.indexOf(id)) return 'open';
  if (st.a[id] !== undefined) return 'same';
  if (!Number.isInteger(o) || o < 0 || o >= s.note.length) return 'choice';
  st.a[id] = o; st.g += s.note[o];
  return '';
}
/* when a step may be used again (0: it never was) */
export const stNext = (R, st, id, span = ms => ms) => st.u[id] ? st.u[id] + span((R.steps[id].use && R.steps[id].use.every) || 0) : 0;
/* what the saved record carries of it (n.sx), written by the server at every save: the figures of the steps done, added up
   by hook, and the choices made. Nothing says what they are of */
export function stMark(R, st, near = null) {
  const f = {}, c = {}, w = {};
  for (const id of Object.keys(R.steps)) {
    if (!st.d[id]) continue;
    const s = R.steps[id];
    const more = stAdds(s, st.x[id] || 0), k = s.again ? Math.max(1, st.n[id] || 0) : 1;
    for (const [h, v] of [...Object.entries(s.fx || {}), ...(more ? [[s.adds.to, more]] : [])]) f[h] = Math.round((f[h] || 0) * 1e6 + v * k * 1e6) / 1e6;
    if (s.use && s.use.as && own(st.c, s.use.as)) c[s.use.as] = st.c[s.use.as];
  }
  for (const h of Object.keys({ ...f, ...c })) { const x = words(near, h); if (x !== undefined) w[h] = x; }
  for (const s of Object.values(R.steps)) if (isTrip(s) && obj(w[s.use.as])) w[s.use.as] = tripWords(s, c[s.use.as] || {}, w[s.use.as]);
  const o = stOnce(R, st);
  return Object.keys(f).length || Object.keys(c).length ? { f, ...(Object.keys(c).length ? { c } : {}), ...(Object.keys(w).length ? { w } : {}), ...(Object.keys(o).length ? { o } : {}) } : null;
}
/* what the nation's figures have gained by its steps in all: the page gives what it has not given yet (n.sxo says what it has) */
export function stOnce(R, st) {
  const o = {}, add = (g, k) => { for (const [h, v] of Object.entries(g || {})) if (k > 0) o[h] = (o[h] || 0) + v * k; };
  for (const [id, s] of Object.entries(R.steps)) if (st.d[id]) { add(s.once, 1); if (isTrip(s)) add(s.use.gain, tripFull(s, st.c[s.use.as]) ? 1 : 0); else if (s.use && s.use.gain) add(s.use.gain, (Array.isArray(st.c[s.use.as]) ? st.c[s.use.as] : []).filter(obj).length); }
  return o;
}
/* what the page is told of it */
export function stView(R, st, now, span = ms => ms) {
  const open = {}, next = {};
  for (const k of Object.keys(R.tracks)) open[k] = stOpen(R, st, k).map(id => ({ id, ...stPrice(R, st, id), have: st.m[id] || [0, 0, 0] }));
  for (const id of Object.keys(st.u)) if (own(R.steps, id)) next[id] = stNext(R, st, id, span);
  /* each place of a row has a wait of its own: 'a2.0', 'a2.1' … */
  for (const [id, s] of Object.entries(R.steps)) if (s.use && s.use.rest !== undefined && Array.isArray(st.c[s.use.as])) st.c[s.use.as].forEach((x, i) => { if (obj(x)) next[id + '.' + i] = x.at + span(s.use.rest); });
  return { now, o: st.o || 0, d: st.d, q: st.q, k: st.k, n: st.n, c: st.c, x: st.x, a: st.a, g: st.g, next, sp: st.sp, open };
}
