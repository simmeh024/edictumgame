/* Forbidden Reach: scenario buttons (docs/forbidden-reach.md › 13; part 0, PR 13; #776).

   A tester sets a situation up at once, to test it, with one of the Reach's computer nations: civic op frScenario
   {s, npc, ...}. Each scenario acts on the caller's own test nation, and on nothing outside the Reach:
     - war    "Start a war with me": the computer nation declares war. The test nation's record is its own game's to
              save, so the server never writes it: the war is a grant (frGrant/{uid}, as the tester tools' are,
              functions/forbidden-tools.js), which the tester's game applies once, as a computer nation's declaration
              is (npcWarTick: wars[npc] {t, by: 1} and a line in its record). The computer nation strikes from then on,
              as any at war does;
     - siege  "Besiege my capital": the war as above when there is none, and a siege of the test nation's capital laid
              by the computer nation: sieges/{npc}_{uid}_{t}, the document a player's siege is (functions/index.js
              siege), which the tester's game reads with every other siege of the region. The defender's side is
              tested: the notice, the siege box, fortifying, surrender. No computer nation makes a final assault, so
              the siege lifts when its time is up, with a peace or with a surrender;
     - casus  "Send me a casus belli": the computer nation sends the test nation one (functions/ca-casus.js, #840), with a
              reason and three demands. The test nation sees what a player would: the pop-up, the countdown, the
              headline. Once its time to answer has passed the tester may begin the war; the computer nation does not;
     - casuswar  "Go to war with me while I was away": as if nobody had played the test nation for 14 days, the computer
              nation's casus belli leaves no time to answer and its war has begun (#841): the war as above, and the casus
              belli it came from. The test nation sees what a player sees who comes back to it;
     - undecl  "Declare war on me without a cause": the computer nation declares war without a casus belli (#843,
              docs/ca-undeclared.md): the war as above, and its public document. The test nation sees what a player
              attacked so sees: the pop-up, the countdown to the first attack, the headline. The countdown is a player's:
              a computer nation's own strikes go as in any war with one;
     - casusans  "Answer my casus belli": the computer nation answers the one the test nation sent it (#842): its
              counter-offer is an apology, and it gives in where an apology is all that is demanded;
     - basesiege  "Besiege and take a base": the computer nation gets a base on the hex the page names, on its own land, and one
              of the test nation's divisions stands on that hex and besieges it (#832, docs/ca-sieges.md); the war as above
              when there is none. The siege is two minutes long, and the final storm always takes a computer nation's base;
     - cease  "Offer me a ceasefire": the computer nation, at war with the test nation in a war the server keeps (casuswar begins
              one), offers it a ceasefire of two days (#845, docs/ca-ceasefires.md). The tester takes it or refuses on its page;
     - peace  "Offer me peace": the same computer nation offers peace, each side keeping the land it holds (#848, docs/ca-cards.md).
              The tester takes it, refuses it or makes an offer of its own, in the war channel or on its page;
     - ask    "Ask me for passage": the computer nation asks to let its armies over the hexes the page names, of the test nation's
              land, for a day, and promises the same in return (#927, docs/ca-passage.md). The tester answers it, and may tell its
              allies. A computer nation sends no army then. Asked for passage itself, it lets every army through at once;
     - fade   "Let my army fade": as if nobody had played the test nation for 14, 25, 35 or 50 days, for its army alone (#851,
              docs/ca-quit.md): no nation fades in the Reach. Each press runs one day of its bases at once. No computer nation
              is asked for;
     - pact   "Offer me a pact": the computer nation offers a treaty (a non-aggression pact unless another kind is
              chosen): treaties/{id} as a player's offer is (functions/treaties.js), which the tester accepts or
              declines on the Diplomacy page. A computer nation never offers one in the real world, so trAnswer reads
              no record for one.
   A later part adds its own scenario as an entry of FR_SCENARIOS here (what it takes, and what it does) and of FRS in
   the game (game/parts/js/2026-12-14-reach-scenarios.js): that is the hook.

   Refused outside the Reach: only a Forbidden Reach test account's call runs in the Reach's database (functions/db.js
   inFr), and every other call is refused before anything is read, so a real account and a real region are never
   touched. */
import { HttpsError } from 'firebase-functions/v2/https';
import { randomBytes } from 'node:crypto';
import { inFr } from './db.js';
import { NPC, warWithNpc } from './alliances.js';
import { nationJSON } from './eligibility.js';
import { FR_GRANT_KEEP } from './forbidden-tools.js';
import { TR_KINDS, TR_PEACE, trId, trLive } from './treaty-rules.js';
import { num, siegeStands } from './war-rules.js';
import { callerMs } from './forbidden.js';
import { caParts } from './ca-gate.js';
import { caCfgLoad } from './ca-config.js';

export const FR_SCEN_REGION = 'forbidden';
/* sieges standing against one test nation at once: enough to test several fronts, few enough that the region's sieges
   (every game of the region reads them all) stay a short list */
export const FR_SIEGE_MAX_ON = 3;

const text = (v, max = 128) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const bad = m => { throw new HttpsError('invalid-argument', m); };
const no = (code, m) => { throw new HttpsError('failed-precondition', m, { code }); };
const newId = () => randomBytes(9).toString('base64url');
const TR_WORD = { nap: 'a non-aggression pact', trade: 'a trade agreement', research: 'a research pact', drill: 'a joint military training pact', skies: 'an open skies treaty' };

/* the computer nation a scenario uses: one of the Reach's own */
function npcOf(d) {
  const id = text(d && d.npc), x = id ? NPC.get(id) : null;
  if (!x || x.reg !== FR_SCEN_REGION) bad('Choose one of the Forbidden Reach’s computer nations.');
  return { id, name: text(x.name, 80) || 'A computer nation' };
}
/* a treaty of a peace kind in force between the two: a computer nation under one never attacks (npcWarTick) */
async function peaceWith(tx, db, uid, npc, now) {
  for (const k of TR_PEACE) { const s = await tx.get(db.doc('treaties/' + trId(k, uid, npc))); if (s.exists && trLive(s.data(), now)) return k; }
  return '';
}
/* the war, as a grant the tester's game applies (FRG_APPLY.war) */
function warGrant(tx, db, uid, g, x, now) {
  const entry = { id: newId(), k: 'war', npc: x.id, nm: x.name, t: now, by: 'A scenario' };
  tx.set(db.doc('frGrant/' + uid), { g: g.concat([entry]).slice(-FR_GRANT_KEEP), at: now });
  return entry.id;
}
async function grantsOf(tx, db, uid) { const s = await tx.get(db.doc('frGrant/' + uid)); return s.exists && Array.isArray(s.get('g')) ? s.get('g') : []; }
/* a war grant the game has not applied yet (or applies at its next look): the war counts as declared */
const warWaiting = (g, npc, founded) => g.some(e => e && e.k === 'war' && e.npc === npc && Number(e.t) > founded);

export const FR_SCENARIOS = Object.freeze({
  war: {
    async run(tx, db, uid, n, d, now) {
      const x = npcOf(d), g = await grantsOf(tx, db, uid), f = num(n.founded);
      if (warWithNpc(n, x.id) || warWaiting(g, x.id, f)) no('fr_scen_war', `${x.name} is at war with you already.`);
      const pk = await peaceWith(tx, db, uid, x.id, now);
      if (pk) no('fr_scen_pact', `${TR_WORD[pk][0].toUpperCase() + TR_WORD[pk].slice(1)} binds ${x.name} and you, so it cannot attack. End it on the Diplomacy page first, or choose another computer nation.`);
      return { npc: x.id, name: x.name, id: warGrant(tx, db, uid, g, x, now) };
    },
  },
  siege: {
    async run(tx, db, uid, n, d, now) {
      const x = npcOf(d), c = d && d.c, f = num(n.founded);
      if (!Number.isInteger(c) || c < 0 || c > 1e6) bad('Your capital is not on the map yet.');
      const g = await grantsOf(tx, db, uid), pk = await peaceWith(tx, db, uid, x.id, now);
      if (pk) no('fr_scen_pact', `${TR_WORD[pk][0].toUpperCase() + TR_WORD[pk].slice(1)} binds ${x.name} and you, so it cannot attack. End it on the Diplomacy page first, or choose another computer nation.`);
      const qs = await tx.get(db.collection('sieges').where('d', '==', uid));
      const on = qs.docs.filter(s => { const v = s.data(); return v.st === 'on' && num(v.df) === f && siegeStands(v, now, callerMs); });
      const same = on.find(s => s.get('a') === x.id && s.get('c') === c);
      if (same) return { npc: x.id, name: x.name, id: same.id, again: true };
      if (on.length >= FR_SIEGE_MAX_ON) no('fr_scen_many', `${FR_SIEGE_MAX_ON} sieges of your capital stand already. Let one run out, or surrender to one, first.`);
      const war = !warWithNpc(n, x.id) && !warWaiting(g, x.id, f) ? warGrant(tx, db, uid, g, x, now) : '';
      const id = `${x.id}_${uid}_${now}`;
      tx.set(db.doc('sieges/' + id), { reg: FR_SCEN_REGION, a: x.id, d: uid, c, t: now, st: 'on', an: x.name, dn: text(n.name, 80), df: f, cn: text(n.capital, 80), npc: true });
      return { npc: x.id, name: x.name, id, ...(war ? { war } : {}) };
    },
  },
  casus: {
    async run(tx, db, uid, n, d, now) {
      const x = npcOf(d), g = await grantsOf(tx, db, uid);
      if (warWithNpc(n, x.id) || warWaiting(g, x.id, num(n.founded))) no('fr_scen_war', `${x.name} is at war with you already.`);
      const pk = await peaceWith(tx, db, uid, x.id, now);
      if (pk) no('fr_scen_pact', `${TR_WORD[pk][0].toUpperCase() + TR_WORD[pk].slice(1)} binds ${x.name} and you. End it on the Diplomacy page first, or choose another computer nation.`);
      const [{ dueAdd }, { casusFromNpc }, cfg, parts] = await Promise.all([import('./ca-resolver.js'), import('./ca-casus.js'), caCfgLoad(), caParts(db)]);
      const r = await casusFromNpc(tx, db, { x, uid, name: n.name, reg: FR_SCEN_REGION, parts, cfg, now, dueAdd });
      if (r.again && (r.casus.st !== 'on' || r.casus.u !== x.id)) no('fr_scen_casus', `There has been a casus belli between ${x.name} and you lately. Choose another computer nation.`);
      return { npc: x.id, name: x.name, id: r.id, w: r.casus.w, ...(r.again ? { again: true } : {}) };
    },
  },
  casuswar: {
    async run(tx, db, uid, n, d, now) {
      const x = npcOf(d), g = await grantsOf(tx, db, uid);
      if (warWithNpc(n, x.id) || warWaiting(g, x.id, num(n.founded))) no('fr_scen_war', `${x.name} is at war with you already.`);
      const pk = await peaceWith(tx, db, uid, x.id, now);
      if (pk) no('fr_scen_pact', `${TR_WORD[pk][0].toUpperCase() + TR_WORD[pk].slice(1)} binds ${x.name} and you, so it cannot attack. End it on the Diplomacy page first, or choose another computer nation.`);
      const [{ dueAdd, dueDrop }, { casusFromNpc }, cfg, parts] = await Promise.all([import('./ca-resolver.js'), import('./ca-casus.js'), caCfgLoad(), caParts(db)]);
      const r = await casusFromNpc(tx, db, { x, uid, name: n.name, reg: FR_SCEN_REGION, parts, cfg, war: true, now, dueAdd, dueDrop });
      if (r.again) no('fr_scen_casus', `There has been a casus belli between ${x.name} and you lately. Choose another computer nation.`);
      return { npc: x.id, name: x.name, id: r.id, war: warGrant(tx, db, uid, g, x, now) };
    },
  },
  undecl: {
    async run(tx, db, uid, n, d, now) {
      const x = npcOf(d), g = await grantsOf(tx, db, uid);
      if (warWithNpc(n, x.id) || warWaiting(g, x.id, num(n.founded))) no('fr_scen_war', `${x.name} is at war with you already.`);
      const pk = await peaceWith(tx, db, uid, x.id, now);
      if (pk) no('fr_scen_pact', `${TR_WORD[pk][0].toUpperCase() + TR_WORD[pk].slice(1)} binds ${x.name} and you, so it cannot attack. End it on the Diplomacy page first, or choose another computer nation.`);
      const [{ dueAdd, dueDrop }, { casusFromNpc }, cfg, parts] = await Promise.all([import('./ca-resolver.js'), import('./ca-casus.js'), caCfgLoad(), caParts(db)]);
      const r = await casusFromNpc(tx, db, { x, uid, name: n.name, reg: FR_SCEN_REGION, parts, cfg, bare: true, now, dueAdd, dueDrop });
      if (r.again) no('fr_scen_casus', `There has been a casus belli between ${x.name} and you lately. Choose another computer nation.`);
      return { npc: x.id, name: x.name, id: r.id, w: r.casus.w, war: warGrant(tx, db, uid, g, x, now) };
    },
  },
  casusans: {
    async run(tx, db, uid, n, d, now) {
      const x = npcOf(d);
      const [{ dueAdd, dueDrop }, { casusFromNpcAnswer }, { casusList, casusOf }, parts] = await Promise.all([import('./ca-resolver.js'), import('./ca-casus-settle.js'), import('./ca-casus-due.js'), caParts(db)]);
      const c = casusList(await tx.get(casusOf(db, uid, x.id))).find(y => y.reg === FR_SCEN_REGION && y.u === uid && y.st === 'on' && y.x >= now);
      if (!c) no('fr_scen_casus', `No casus belli of yours to ${x.name} stands. Send it one first, on its page.`);
      const r = await casusFromNpcAnswer(tx, db, { c, reg: FR_SCEN_REGION, parts, now, dueAdd, dueDrop });
      return { npc: x.id, name: x.name, id: c.id, gave: r.casus.st === 'gave', ...(r.dup ? { again: true } : {}) };
    },
  },
  basesiege: {
    async run(tx, db, uid, n, d, now) {
      const x = npcOf(d), c = d && d.c, f = num(n.founded);
      if (!Number.isInteger(c) || c < 0 || c > 1e6) bad('No hex of that nation can take a base.');
      const g = await grantsOf(tx, db, uid), pk = await peaceWith(tx, db, uid, x.id, now);
      if (pk) no('fr_scen_pact', `${TR_WORD[pk][0].toUpperCase() + TR_WORD[pk].slice(1)} binds ${x.name} and you. End it on the Diplomacy page first, or choose another computer nation.`);
      const [{ dueAdd }, { siegeOfNpc }, cfg, parts] = await Promise.all([import('./ca-resolver.js'), import('./ca-siege.js'), caCfgLoad(), caParts(db)]);
      const r = await siegeOfNpc(tx, db, { x, uid, reg: FR_SCEN_REGION, parts, cfg, c, now, dueAdd });
      if (r.why) no(r.why, r.say);
      const war = !warWithNpc(n, x.id) && !warWaiting(g, x.id, f) ? warGrant(tx, db, uid, g, x, now) : '';
      return { npc: x.id, name: x.name, ...r, ...(war ? { war } : {}) };
    },
  },
  cease: {
    async run(tx, db, uid, n, d, now) {
      const x = npcOf(d), [{ ceaseFromNpc }, { vals }, parts] = await Promise.all([import('./ca-cease.js'), caCfgLoad(), caParts(db)]);
      const r = await ceaseFromNpc(tx, db, { x, uid, reg: FR_SCEN_REGION, parts, vals, now });
      if (r.why) no(r.why, r.say);
      return { npc: x.id, name: x.name, ...r };
    },
  },
  peace: {
    async run(tx, db, uid, n, d, now) {
      const x = npcOf(d), [{ peaceFromNpc }, parts] = await Promise.all([import('./ca-peace.js'), caParts(db)]);
      const r = await peaceFromNpc(tx, db, { x, uid, reg: FR_SCEN_REGION, parts, now });
      if (r.why) no(r.why, r.say);
      return { npc: x.id, name: x.name, ...r };
    },
  },
  ask: {
    async run(tx, db, uid, n, d, now) {
      const x = npcOf(d), g = await grantsOf(tx, db, uid);
      if (warWithNpc(n, x.id) || warWaiting(g, x.id, num(n.founded))) no('fr_scen_war', `${x.name} is at war with you already.`);
      const [{ dueAdd, dueDrop }, { askFromNpc }, parts] = await Promise.all([import('./ca-resolver.js'), import('./ca-ask.js'), caParts(db)]);
      const r = await askFromNpc(tx, db, { x, uid, reg: FR_SCEN_REGION, parts, hx: d && d.hx, now, dueAdd, dueDrop });
      if (r.why) no(r.why, r.say);
      return { npc: x.id, name: x.name, ...r };
    },
  },
  fade: {
    async run(tx, db, uid, n, d, now) {
      const [{ dueAdd, dueDrop }, { quitTry }, parts] = await Promise.all([import('./ca-resolver.js'), import('./ca-quit-leave.js'), caParts(db)]);
      const r = await quitTry(tx, db, { uid, reg: FR_SCEN_REGION, parts, st: text(d && d.st, 16), now, dueAdd, dueDrop });
      if (r.why) no(r.why, r.say);
      return { st: r.st };
    },
  },
  pact: {
    async run(tx, db, uid, n, d, now) {
      const x = npcOf(d), k0 = d && d.k ? d.k : 'nap', k = TR_KINDS.includes(k0) ? k0 : '';
      if (!k) bad('Choose a kind of treaty.');
      const g = await grantsOf(tx, db, uid);
      if (warWithNpc(n, x.id) || warWaiting(g, x.id, num(n.founded))) no('fr_scen_peace', `You are at war with ${x.name}, which signs nothing until there is peace.`);
      const tid = trId(k, uid, x.id), ref = db.doc('treaties/' + tid), s = await tx.get(ref), T = s.exists ? s.data() : null;
      if (T && trLive(T, now)) no('fr_scen_exists', `${TR_WORD[k][0].toUpperCase() + TR_WORD[k].slice(1)} with ${x.name} is in force already.`);
      if (T && T.st === 'offered' && T.a === x.id) return { npc: x.id, name: x.name, k, tid, again: true };
      const f = num(n.founded);
      tx.set(ref, { k, reg: FR_SCEN_REGION, p: [uid, x.id].sort(), f: f ? { [uid]: f } : {}, a: x.id, b: uid, st: 'offered', t: now, npc: true });
      return { npc: x.id, name: x.name, k, tid };
    },
  },
});
export const FR_SCEN_KEYS = Object.freeze(Object.keys(FR_SCENARIOS));

/* civic op frScenario: a test account's own test nation, in the Reach. → {ok, s, npc, name, ...what the scenario did} */
export async function frScenario(db, uid, d) {
  if (!inFr()) no('fr_scen_real', 'Scenarios are for the Forbidden Reach alone.');
  const s = text(d && d.s, 16), sc = Object.prototype.hasOwnProperty.call(FR_SCENARIOS, s) ? FR_SCENARIOS[s] : null;
  if (!sc) bad('Choose a scenario.');
  return db.runTransaction(async tx => {
    const ns = await tx.get(db.doc('nations/' + uid));
    if (!ns.exists || ns.get('reg') !== FR_SCEN_REGION) no('fr_scen_nation', 'Your test nation is not in the Forbidden Reach yet.');
    const out = await sc.run(tx, db, uid, nationJSON(ns), d, Date.now());
    return { ok: true, s, ...out };
  });
}
export const isFrScenarioOp = op => op === 'frScenario';
