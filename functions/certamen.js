import { HttpsError } from 'firebase-functions/v2/https';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { eligibility, refuse } from './eligibility.js';
import { CT, CT_KEYS, CT_REPORT, ctHas, ctOffice, ctOk, ctEd, ctTimes, ctClock, ctPhase, ctPlanFill, ctWhere, ctPlanCheck, ctSnap, ctMask, ctOpt, ctAllow, ctBallot, ctRank, ctSuspect, CT_ANN, ctAnnId, ctAnnText } from './certamen-core.js';
import { RC_KEEP } from './regionchat.js';
import { perDb, dbName, inFr } from './db.js';
import { FR_REGION } from './forbidden.js';
import DATA from './civic-data.json' with { type: 'json' };

/* Certamen: the weekly competition of every region together (functions/certamen-core.js has the calendar and the
   rules), kept wholly here (civic ops ct*), so nobody sees whose entry they vote for, a vote total before the results,
   or writes one.
     certamenPlan/main            public: the seasons {s: {season: {e: first edition, c: [category a week]}}}, written
                                  ahead (the season after the current one always exists); staff change weeks not opened
     certamen/{e}                 public: an edition {e, s, w, c, open, close, end, st, n: entries, pub?: 1 once the
                                  gallery is open, res?: the results, hw?: 1 once the hall is written, cx?: why cancelled,
                                  ann?: when every region's chat was told the edition opened}
                                  st: scheduled | entries | voting | finalising | results | archived | cancelled
                                  res {at, all, votes, voters, top: [{e, u, nm, rg, d, v, pl}] (every entry placed 1 to 3), club?: 1}
     certamen/{e}/gallery/{eid}   public once pub: an entry as voters see it {k: its place in the shuffle, d: the design}
     certamen/{e}/hall/{eid}      public, written with the results: {u, nm, rg, d, v, pl, t}
     certamen/{e}/entries/{eid}   server only: {u, nm, rg, d: the design as JSON, o: the choice, t, k}
     certamen/{e}/mine/{uid}      server only: {e: the entry of this player}
     certamen/{e}/ballots/{uid}   server only: {v: [entry ids], t, f: when the voter's nation was founded, g: 1 from a guest nation, rp?: reports sent}
     certamen/{e}/reps/{eid~uid}  server only: a voter's report {e, by, why, note, t}; the entry keeps the count in rp
   An edition moves on by itself: the schedule (functions/home-live.js, every five minutes) and every request of the
   page run ctDue, which opens the gallery when voting starts and publishes the results once voting ends. Every step
   can be taken again: the results are published once, each winner's Club week is granted once (keyed ct-<e>), and
   the hall is rewritten if a close was cut short. Any nation enters and votes, a guest nation too (voting needs a
   nation a day old); a ballot from a guest nation is marked g, so the staff see when an entry's votes come mostly from guests. */
const id20 = v => typeof v === 'string' && /^[A-Za-z0-9]{20}$/.test(v) ? v : '';
const root = e => 'certamen/' + e;
const PLAN = 'certamenPlan/main';
const line = (v, k) => String(v || '').slice(0, k);
/* a voter's nation must be a day old (eligibility's own message speaks of the Assembly) */
const oldEnough = el => { const at = (el.born || 0) + CT.VOTE_AGE; if (CT.VOTE_AGE && Date.now() < at) throw new HttpsError('failed-precondition', 'A nation may vote in Certamen once it is a day old.', { code: 'nation_too_young', readyAt: at }); return el; };
/* the emulators may shift Certamen's clock (ctTest/clock {skew}), so a test can walk through a week */
export async function ctClockNow(db) {
  if (process.env.FUNCTIONS_EMULATOR !== 'true') return Date.now();
  const s = await db.doc('ctTest/clock').get();
  return Date.now() + (s.exists ? Number(s.get('skew')) || 0 : 0);
}

/* the plan, made whole up to the season after now's (written once when a season is added), kept a minute here (for each
   database: functions/db.js) */
const planMemos = perDb(() => ({ m: null }));
async function planFor(db, e, fresh) {
  const M = planMemos(db), planMemo = M.m;
  if (!fresh && planMemo && Date.now() - planMemo.at < 60000 && ctWhere(planMemo.plan, e + CT.CATS.length)) return planMemo.plan;
  const plan = await db.runTransaction(async tx => {
    const s = await tx.get(db.doc(PLAN)), have = s.exists ? s.data() : {}, out = ctPlanFill(have, e);
    if (out.added) tx.set(db.doc(PLAN), { s: out.plan.s, at: Date.now() }, { merge: true });
    return out.plan;
  });
  M.m = { at: Date.now(), plan };
  return plan;
}
/* an edition's summary as the calendar and the plan make it (the category is fixed once the summary is written) */
function headOf(plan, e) {
  const w = ctWhere(plan, e), t = ctTimes(e);
  return w ? { e, s: w.s, w: w.w, c: w.c, open: t.open, close: t.close, end: t.end } : null;
}

/* ── moving on ── the editions around now: the next one announced, the current one opened, its gallery opened when
   voting starts, its results published when voting ends; the one before archived once a later one has results */
const running = new Map();
export async function ctDue(db, now) {
  const key = dbName(db) + '|due';
  if (!running.has(key)) running.set(key, dueRun(db, now).finally(() => running.delete(key)));
  return running.get(key);
}
async function dueRun(db, now) {
  const cur = ctEd(now), plan = await planFor(db, cur), done = [];
  for (const e of [cur - 1, cur, cur + 1]) {
    if (!ctOk(e)) continue;
    const ref = db.doc(root(e)), s = await ref.get(), sum = s.exists ? s.data() : null, clock = ctClock(e, now);
    if (sum && sum.st === 'cancelled') continue;
    if (!sum) {
      if (e < cur && clock === 'finalising') continue;   // an old edition nobody opened: nothing to publish
      const head = headOf(await planFor(db, cur, true), e);   // read afresh: staff may just have reordered the weeks
      if (!head) continue;
      await db.runTransaction(async tx => {
        const again = await tx.get(ref);
        if (!again.exists) tx.set(ref, { ...head, st: clock === 'finalising' ? 'finalising' : clock, n: 0, ...(clock === 'voting' || clock === 'finalising' ? { pub: 1 } : {}) });
      });
      done.push(e + ':new');
      if (clock === 'entries' && await announce(db, e)) done.push(e + ':ann');
      if (clock === 'finalising') { await ctFinal(db, e, now); done.push(e + ':final'); }
      continue;
    }
    if (clock === 'entries' && sum.st === 'scheduled') { await ref.set({ st: 'entries' }, { merge: true }); done.push(e + ':entries'); }
    else if (clock === 'voting' && (sum.st === 'scheduled' || sum.st === 'entries' || !sum.pub)) { await ref.set({ st: 'voting', pub: 1 }, { merge: true }); done.push(e + ':voting'); }
    else if (clock === 'finalising' && !(sum.st === 'results' || sum.st === 'archived') || (sum.st === 'results' && !(sum.hw === 1 && sum.res && sum.res.club === 1))) {
      await ctFinal(db, e, now); done.push(e + ':final');
    }
    if (clock === 'entries' && !sum.ann && await announce(db, e)) done.push(e + ':ann');
  }
  /* the edition before the latest one with results is archived */
  const prev = db.doc(root(cur - 2));
  if (ctOk(cur - 2)) { const p = await prev.get(); if (p.exists && p.get('st') === 'results') { await prev.set({ st: 'archived' }, { merge: true }); done.push(cur - 2 + ':archived'); } }
  return done;
}

/* ── the announcement: when an edition opens for entries, one line in every region's chat, rchat/{reg}/chat/{id}
   {a 'certamen', nm 'Certamen', x, t, exp, st 'admin', tm: true, sys 'ct', c: the category, e: the edition}, under one id
   (ctAnnId), written once, in the transaction that marks the summary (ann). game/edictum.html draws it with the
   category's icon and a link to the page; a game from before draws an Edictum team line with the words. The emulators
   announce only when a test asks (ctTest/clock {ann: 1}), so other suites' chats stay as they expect them. ── */
const REGIONS = (DATA.regions || []).map(R => R.id);
/* the regions of the world under way: the real ones, or the Forbidden Reach's own chat alone when its tick (or a test
   account's call) moves the Reach's Certamen on, in the Reach's database (part 0, PR 11) */
const annRegions = () => inFr() ? [FR_REGION] : REGIONS;
async function annOn(db) {
  if (process.env.FUNCTIONS_EMULATOR !== 'true') return true;
  const s = await db.doc('ctTest/clock').get();
  return s.exists && s.get('ann') === 1;
}
async function announce(db, e) {
  const regs = annRegions();
  if (!regs.length || !(await annOn(db))) return false;
  const ref = db.doc(root(e)), id = ctAnnId(e);
  return db.runTransaction(async tx => {
    const s = await tx.get(ref), c = s.exists ? s.get('c') : '';
    if (!s.exists || s.get('ann') || s.get('st') === 'cancelled' || !CT_ANN[c]) return false;
    const now = Date.now(), x = ctAnnText(e, c), exp = Timestamp.fromMillis(now + RC_KEEP);
    tx.set(ref, { ann: now }, { merge: true });
    for (const reg of regs) tx.set(db.doc('rchat/' + reg + '/chat/' + id), { a: 'certamen', nm: 'Certamen', x, t: now, exp, st: 'admin', tm: true, sys: 'ct', c, e });
    return true;
  });
}

/* the results: work out the places, publish them (once), grant every first place its Club week (once), then write the
   hall. Every step can be taken again by a later run if this one is cut short. */
export async function ctFinal(db, e, now) {
  const ref = db.doc(root(e)), s = await ref.get();
  if (s.exists && (s.get('st') === 'cancelled')) return;
  if (s.exists && (s.get('st') === 'results' || s.get('st') === 'archived') && s.get('hw') === 1 && s.get('res.club') === 1) return;
  if (s.exists) await ref.set({ st: s.get('st') === 'results' || s.get('st') === 'archived' ? s.get('st') : 'finalising' }, { merge: true });
  const [entries, ballots] = await Promise.all([db.collection(root(e) + '/entries').get(), db.collection(root(e) + '/ballots').get()]);
  const info = new Map(entries.docs.map(d => [d.id, d]));
  const out = ctRank(entries.docs.map(d => ({ id: d.id, uid: d.get('u'), t: d.get('t') })), ballots.docs.map(b => ({ uid: b.id, v: b.get('v') || [] })));
  const row = r => { const d = info.get(r.id); return { e: r.id, u: r.uid, nm: line(d.get('nm'), 80), rg: line(d.get('rg'), 40), d: d.get('d') || '', o: d.get('o') ?? null, v: r.v, pl: r.pl }; };
  const res = { at: now, all: entries.size, votes: out.votes, voters: out.voters, top: out.ranked.filter(r => r.pl >= 1 && r.pl <= CT.PRIZES.length).slice(0, 12).map(row) };
  const kept = await db.runTransaction(async tx => {
    const x = await tx.get(ref);
    if (x.exists && (x.get('st') === 'results' || x.get('st') === 'archived') && x.get('res')) return x.get('res');
    tx.set(ref, { st: 'results', n: entries.size, res }, { merge: true });
    return res;
  });
  /* every first place's week of the Chancery Club, granted once whoever calls (keyed by the edition) */
  if (kept.club !== 1) {
    const { grantPrizeWeek } = await import('./shop.js');
    let all = true;
    for (const r of (kept.top || []).filter(r => r.pl === 1 && r.u)) {
      /* one winner's failure (the shop's settling, say) neither stops the others nor the hall; the next run tries again */
      try { await grantPrizeWeek(r.u, 'ct-' + e, now); } catch (err) { all = false; console.error('certamen: club week', e, r.u, err && err.message); }
    }
    if (all) await ref.set({ res: { club: 1 } }, { merge: true });
  }
  if (!(s.exists && s.get('hw') === 1)) {
    const rows = out.ranked.map(r => ({ ...row(r), t: r.t }));
    for (let i = 0; i < rows.length; i += 400) {
      const b = db.batch();
      for (const r of rows.slice(i, i + 400)) { const { e: eid, ...rest } = r; b.set(db.doc(root(e) + '/hall/' + eid), rest); }
      await b.commit();
    }
    await ref.set({ hw: 1 }, { merge: true });
  }
}

/* ── the page ── */
/* what the page needs: the edition of now and its phase by the server's clock, how many entries are in, the caller's
   own entry and ballot, and the plan around it. It also moves on whatever is due. */
async function ctState(db, who) {
  const now = await ctClockNow(db), e = ctEd(now);
  await ctDue(db, now);
  const plan = await planFor(db, e);
  const [sum, mine, ballot] = await Promise.all([db.doc(root(e)).get(), db.doc(root(e) + '/mine/' + who.uid).get(), db.doc(root(e) + '/ballots/' + who.uid).get()]);
  const st = sum.exists ? sum.get('st') : '', phase = ctPhase(e, now, st), head = sum.exists ? { s: sum.get('s'), w: sum.get('w'), c: sum.get('c') } : (ctWhere(plan, e) || {});
  let entry = null;
  if (mine.exists) { const x = await db.doc(root(e) + '/entries/' + mine.get('e')).get(); if (x.exists) entry = { e: x.id, d: x.get('d'), o: x.get('o') ?? null, t: x.get('t') }; }
  const n = (sum.exists && sum.get('n')) || 0;
  return { e, now, phase, ...head, t: ctTimes(e), n, mine: entry, allow: ctAllow(n, !!entry), reg: !!who.registered,
    ballot: phase === 'voting' && ballot.exists ? (ballot.get('v') || []) : [], plan: plan.s };
}

/* the choices a category offers are checked here; the design comes from the nation's own save */
async function ctEnter(db, who, d) {
  const now = await ctClockNow(db), e = ctEd(now);
  if (ctClock(e, now) !== 'entries') refuse('ct_closed', 'Entries are closed for this week’s competition.');
  const sum = await db.doc(root(e)).get();
  if (sum.exists && sum.get('st') === 'cancelled') refuse('ct_cancelled', 'This edition was cancelled.');
  const plan = await planFor(db, e), cat = (sum.exists && sum.get('c')) || (ctWhere(plan, e) || {}).c;
  if (!CT_KEYS[cat]) refuse('ct_closed', 'There is no competition this week.');
  const o = ctOpt(cat, d.o);
  return db.runTransaction(async tx => {
    const el = await eligibility(tx, who, { linked: false, age: CT.ENTER_AGE }), mineRef = db.doc(root(e) + '/mine/' + who.uid), mine = await tx.get(mineRef);
    /* the Shop pieces the player holds, by the shop's own list: the entry shows only those (certamen-core.js ctSnap) */
    const finery = await tx.get(db.doc('finery/' + who.uid)), fin = finery.exists && Array.isArray(finery.get('c')) ? finery.get('c') : [];
    if (!ctHas(cat, el.n)) refuse('ct_empty', cat === 'sedes' ? 'Choose a room for Certamen first: any of the thirteen, decorated as you like.' : 'Your nation has no flag yet: design one first.');
    const oo = cat === 'sedes' ? ctOffice(el.n, o).o : o;   // the office entered: the one chosen, or the only one the nation has
    const snap = ctSnap(cat, el.n, oo, fin), anon = snap && ctMask(snap);
    if (!snap || !anon) refuse('ct_empty', 'Your nation’s design could not be entered. Change it a little and try again.');
    const headRef = db.doc(root(e)), head = await tx.get(headRef);
    const ref = mine.exists ? db.doc(root(e) + '/entries/' + mine.get('e')) : db.collection(root(e) + '/entries').doc();
    const k = Math.random();
    tx.set(ref, { u: who.uid, nm: line(el.n.name, 80), rg: line(el.n.reg, 40), d: snap, o: oo, t: now, k });
    tx.set(db.doc(root(e) + '/gallery/' + ref.id), { k, d: anon, c: cat });
    if (!mine.exists) {
      tx.set(mineRef, { e: ref.id, t: now });
      const base = head.exists ? {} : { ...headOf(plan, e), st: 'entries' };
      tx.set(headRef, { ...base, n: FieldValue.increment(1) }, { merge: true });
    }
    return { ok: true, t: now, e: ref.id, d: snap, o: oo, first: !mine.exists && !(head.exists && head.get('n') > 0), fresh: !mine.exists };
  });
}
async function drop(db, e, uid) {
  return db.runTransaction(async tx => {
    const mineRef = db.doc(root(e) + '/mine/' + uid), mine = await tx.get(mineRef);
    if (!mine.exists) return '';
    tx.delete(db.doc(root(e) + '/entries/' + mine.get('e'))); tx.delete(db.doc(root(e) + '/gallery/' + mine.get('e'))); tx.delete(mineRef);
    tx.set(db.doc(root(e)), { n: FieldValue.increment(-1) }, { merge: true });
    return mine.get('e');
  });
}
/* take one's entry out again, while entries are open */
async function ctWithdraw(db, who) {
  const now = await ctClockNow(db), e = ctEd(now);
  if (ctClock(e, now) !== 'entries') refuse('ct_closed', 'Entries are closed: the entry stays in.');
  return { ok: !!(await drop(db, e, who.uid)) };
}
async function voting(db) {
  const now = await ctClockNow(db), e = ctEd(now);
  if (ctClock(e, now) !== 'voting') refuse('ct_not_voting', 'Voting is not open.');
  const sum = await db.doc(root(e)).get();
  if (sum.exists && sum.get('st') === 'cancelled') refuse('ct_cancelled', 'This edition was cancelled.');
  return { now, e, n: sum.exists ? sum.get('n') || 0 : 0 };
}
/* a ballot: up to CT.VOTES distinct entries, never one's own, each worth one vote. Sent whole, it replaces the last one;
   an empty ballot takes every vote back. */
async function ctVote(db, who, d) {
  const { now, e, n } = await voting(db);
  return db.runTransaction(async tx => {
    const el = oldEnough(await eligibility(tx, who, { linked: false }));
    const mine = await tx.get(db.doc(root(e) + '/mine/' + who.uid)), own = mine.exists ? mine.get('e') : '';
    const v = ctBallot(d.v, ctAllow(n, !!own), own);
    if (!v) throw new HttpsError('invalid-argument', `Choose up to ${ctAllow(n, !!own)} different entries, not your own.`);
    const docs = v.length ? await tx.getAll(...v.map(x => db.doc(root(e) + '/entries/' + x))) : [];
    if (docs.some(x => !x.exists)) refuse('ct_gone', 'An entry you chose is no longer in the competition. Choose again.');
    if (docs.some(x => x.get('u') === who.uid)) refuse('ct_own', 'You cannot vote for your own entry.');
    const bRef = db.doc(root(e) + '/ballots/' + who.uid), had = await tx.get(bRef);
    tx.set(bRef, { v, t: now, f: el.born || 0, g: who.registered ? 0 : 1 }, { merge: true });
    return { ok: true, v, first: !(had.exists && (had.get('v') || []).length) };
  });
}
/* a voter reports an entry to the staff. Once per entry and voter; a second report replaces the first. */
async function ctReport(db, who, d) {
  const eid = id20(d.eid), why = CT_REPORT.includes(d.why) ? d.why : '', note = typeof d.note === 'string' ? d.note.replace(/[<>]/g, '').trim().slice(0, 300) : '';
  if (!eid || !why) throw new HttpsError('invalid-argument', 'Choose an entry and a reason.');
  const { now, e } = await voting(db);
  return db.runTransaction(async tx => {
    oldEnough(await eligibility(tx, who, { linked: false }));
    const xRef = db.doc(root(e) + '/entries/' + eid), rRef = db.doc(root(e) + '/reps/' + eid + '~' + who.uid), bRef = db.doc(root(e) + '/ballots/' + who.uid);
    const [x, r, b] = await Promise.all([tx.get(xRef), tx.get(rRef), tx.get(bRef)]);
    if (!x.exists) refuse('ct_gone', 'That entry is no longer in the competition.');
    if (x.get('u') === who.uid) refuse('ct_own', 'You cannot report your own entry.');
    const had = b.exists ? b.get('rp') || 0 : 0;
    if (!r.exists && had >= CT.REPORT_MAX) refuse('ct_reports', 'You have reported as many entries as a voter may this week.');
    tx.set(rRef, { e: eid, by: who.uid, why, note, t: now });
    if (!r.exists) { tx.update(xRef, { rp: FieldValue.increment(1) }); tx.set(bRef, { rp: had + 1 }, { merge: true }); }
    return { ok: true };
  });
}

/* ── the staff's page (admin portal › Certamen) ── */
const staff = who => { if (!who.admin && !who.mod) throw new HttpsError('permission-denied', 'Staff only.'); };
const admin = who => { if (!who.admin) throw new HttpsError('permission-denied', 'Admins only.'); };
const audit = (w, db, who, action, extra) => w.create(db.collection('adminAudit').doc(), { actor: who.uid, action, outcome: 'completed', at: FieldValue.serverTimestamp(), ...extra });
/* an edition as the staff see it: every entry with its nation, live votes, reports and marks; the plan */
async function ctAdmin(db, who, d) {
  staff(who);
  const now = await ctClockNow(db), cur = ctEd(now), e = ctOk(d.e) && d.e <= cur + 1 ? d.e : cur;
  await ctDue(db, now);
  const plan = await planFor(db, cur);
  const [sum, entries, ballots, reps] = await Promise.all([db.doc(root(e)).get(), db.collection(root(e) + '/entries').get(), db.collection(root(e) + '/ballots').get(),
    db.collection(root(e) + '/reps').orderBy('t', 'desc').limit(300).get()]);
  const B = ballots.docs.map(b => ({ uid: b.id, v: b.get('v') || [], f: b.get('f') || 0, g: b.get('g') ? 1 : 0 }));
  const live = ctRank(entries.docs.map(x => ({ id: x.id, uid: x.get('u'), t: x.get('t') })), B), sus = ctSuspect(B, ctTimes(e).close);
  const by = new Map(live.ranked.map(r => [r.id, r]));
  const names = new Map(entries.docs.map(x => [x.get('u'), line(x.get('nm'), 80)]));
  const repBy = [...new Set(reps.docs.map(r => r.get('by')))].filter(u => !names.has(u));
  for (let i = 0; i < repBy.length; i += 300) {
    const docs = await db.getAll(...repBy.slice(i, i + 300).map(u => db.doc('summaries/' + u)), { fieldMask: ['name'] });
    for (const s of docs) if (s.exists) names.set(s.id, line(s.get('name'), 80));
  }
  const list = entries.docs.map(x => { const r = by.get(x.id) || {}, m = sus[x.id];
    return { eid: x.id, u: x.get('u'), nm: x.get('nm') || '', rg: x.get('rg') || '', d: x.get('d') || '', o: x.get('o') ?? null, t: x.get('t') || 0, v: r.v || 0, pl: r.pl || 0, rp: x.get('rp') || 0, ...(m && m.notes.length ? { sus: m.notes, young: m.young, lone: m.lone } : {}) }; })
    .sort((a, b) => b.rp - a.rp || b.v - a.v || a.t - b.t);
  const reports = reps.docs.map(r => ({ id: r.id, eid: r.get('e'), by: r.get('by'), byNm: names.get(r.get('by')) || '', why: r.get('why'), note: r.get('note') || '', t: r.get('t') || 0 }));
  return { e, cur, now, phase: ctPhase(e, now, sum.exists ? sum.get('st') : ''), t: ctTimes(e), sum: sum.exists ? sum.data() : null, where: ctWhere(plan, e),
    entries: list, voters: live.voters, votes: live.votes, reports, plan: plan.s };
}
/* staff take an entry out, at any time before the results */
async function ctRemove(db, who, d) {
  staff(who);
  const eid = id20(d.eid), now = await ctClockNow(db), e = ctEd(now);
  if (!eid) throw new HttpsError('invalid-argument', 'Choose an entry.');
  const ph = ctClock(e, now);
  if (ph !== 'entries' && ph !== 'voting') refuse('ct_closed', 'The voting is over.');
  const x = await db.doc(root(e) + '/entries/' + eid).get();
  if (!x.exists) return { ok: false };
  const ok = !!(await drop(db, e, x.get('u')));
  if (ok) { const b = db.batch(); audit(b, db, who, 'certamen_remove', { target: line(x.get('u'), 128), name: line(x.get('nm'), 80), reg: line(x.get('rg'), 40), reason: line(d.why, 300) || 'Certamen', edition: e, entry: eid }); await b.commit(); }
  return { ok };
}
/* staff close an entry's reports without taking it out */
async function ctDismiss(db, who, d) {
  staff(who);
  const eid = id20(d.eid), now = await ctClockNow(db), e = ctOk(d.e) ? d.e : ctEd(now);
  if (!eid) throw new HttpsError('invalid-argument', 'Choose an entry.');
  const reps = await db.collection(root(e) + '/reps').where('e', '==', eid).get(), b = db.batch(), x = await db.doc(root(e) + '/entries/' + eid).get();
  for (const r of reps.docs) b.delete(r.ref);
  if (x.exists) b.update(x.ref, { rp: 0 });
  audit(b, db, who, 'certamen_dismiss', { target: line(x.exists ? x.get('u') : '', 128), name: line(x.exists ? x.get('nm') : '', 80), edition: e, entry: eid, reports: reps.size });
  await b.commit();
  return { ok: true, n: reps.size };
}
/* an admin cancels an edition that has not published its results (it gives no prizes; the calendar goes on), or
   undoes that while it has not opened */
async function ctCancel(db, who, d) {
  admin(who);
  const now = await ctClockNow(db), e = ctOk(d.e) ? d.e : 0, why = line(typeof d.why === 'string' ? d.why.replace(/[<>]/g, '') : '', 200);
  if (!e || e < ctEd(now) || e > ctEd(now) + 8) throw new HttpsError('invalid-argument', 'Choose the current edition or one of the next eight.');
  const ref = db.doc(root(e)), s = await ref.get(), st = s.exists ? s.get('st') : '';
  if (st === 'results' || st === 'archived') refuse('ct_closed', 'The results of that edition are out.');
  const plan = await planFor(db, e), b = db.batch();
  if (d.undo) {
    if (st !== 'cancelled') return { ok: false };
    if (ctClock(e, now) === 'finalising') refuse('ct_closed', 'That edition’s time is over.');
    b.set(ref, { st: ctClock(e, now), cx: FieldValue.delete() }, { merge: true });
  } else b.set(ref, { ...(s.exists ? {} : { ...headOf(plan, e), n: 0 }), st: 'cancelled', cx: why || 'Cancelled by the staff' }, { merge: true });
  audit(b, db, who, d.undo ? 'certamen_uncancel' : 'certamen_cancel', { edition: e, reason: why });
  await b.commit();
  return { ok: true };
}
/* an admin changes the order of a season's weeks that have not opened */
async function ctPlanEdit(db, who, d) {
  admin(who);
  const now = await ctClockNow(db), season = Number.isInteger(d.s) ? d.s : 0, list = Array.isArray(d.c) ? d.c.map(String) : null;
  const plan = await planFor(db, ctEd(now), true), why = ctPlanCheck(plan, season, list, now);
  if (why) refuse('ct_plan', { no_season: 'There is no such season yet.', not_a_season: 'A season holds every category once.', opened: 'Weeks that have opened cannot change.', repeat: 'A category would come two weeks running.' }[why]);
  const S = plan.s[season], b = db.batch();
  b.set(db.doc(PLAN), { s: { [season]: { e: S.e, c: list } }, at: now }, { merge: true });
  /* an edition already announced (its summary written) but not opened follows */
  for (let i = 0; i < list.length; i++) if (ctClock(S.e + i, now) === 'scheduled' && list[i] !== S.c[i]) b.set(db.doc(root(S.e + i)), { c: list[i] }, { merge: true });
  audit(b, db, who, 'certamen_plan', { season, from: S.c.join(','), to: list.join(',') });
  await b.commit();
  planMemos(db).m = null;
  return { ok: true };
}
/* staff run whatever is due now (it runs by itself every few minutes too) */
async function ctRunNow(db, who) {
  staff(who);
  return { ok: true, done: await ctDue(db, await ctClockNow(db)) };
}

/* a closed account, or a nation an admin removes: its entry leaves an edition still open, its ballots and reports go.
   The halls forget its name through fcForget (functions/flagcomp-forget.js), which clears every 'hall' with its uid. */
export async function ctForget(db, uid, now = Date.now()) {
  const e = ctEd(now);
  for (const x of [e, e - 1]) {
    if (!ctOk(x)) continue;
    const ph = ctClock(x, now);
    if (ph === 'entries' || ph === 'voting') await drop(db, x, uid).catch(() => '');
    await db.doc(root(x) + '/ballots/' + uid).delete().catch(() => {});
    await db.doc(root(x) + '/mine/' + uid).delete().catch(() => {});
    const reps = await db.collection(root(x) + '/reps').where('by', '==', uid).get().catch(() => ({ docs: [] }));
    for (const r of reps.docs) await r.ref.delete().catch(() => {});
  }
}

/* the schedule's tick (functions/home-live.js) */
export async function ctTick(db) { return ctDue(db, await ctClockNow(db)); }

const OPS = { ctState, ctEnter, ctWithdraw, ctVote, ctReport, ctAdmin, ctRemove, ctDismiss, ctCancel, ctPlanEdit, ctRunNow };
export const isCertamenOp = op => Object.prototype.hasOwnProperty.call(OPS, op);
export function certamenOp(db, who, d) { return OPS[d.op](db, who, d); }
