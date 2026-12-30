// The Frontier Orchestrator's engine (docs/frontier-orchestrator.md): every number it decides, as pure functions.
//
// Nothing here reads the database, the clock or anything random: a run is `evaluate(snapshot)`, which takes everything
// it needs as arguments and returns the new state, the decisions, the log lines and the labels players see. The same
// snapshot always gives the same answer, so the whole orchestrator is tested by node --test with no emulator
// (test/efo-rules.test.mjs) and the admin simulator (functions/efo.js, efoSim) is the same call with a made-up
// snapshot and no database handle at all. No AI and no outside service takes part in any of it.
//
// functions/efo.js gathers the snapshot, applies the writes and holds every Firestore line. It holds no formula.
export const EFO_V = 1;
export const MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR;
/* the window query's limit, the log's bounds and the 24 hour chart's length (one point a run, 288 runs a day) */
export const EFO_WINDOW_MAX = 3000, EFO_LOG_MAX = 2000, EFO_LOG_KEEP = 30 * DAY, EFO_FOUND_KEEP = 30 * DAY, EFO_PRUNE_MAX = 200, EFO_HIST = 288;
export const MODES = ['normal', 'elevated', 'surge', 'breakout', 'hypergrowth'];
export const MODE_NAME = { normal: 'Normal', elevated: 'Elevated', surge: 'Surge', breakout: 'Breakout', hypergrowth: 'Hypergrowth' };
/* the lifecycle states, derived in stateOf: no stored enum that could disagree with regionStatus */
export const LIFECYCLE = ['dormant', 'preparing', 'open', 'frontier', 'thriving', 'limited', 'full', 'suspended'];
/* the kinds of decision log entry (efoLog/<id>.k) */
export const LOG_KINDS = ['MODE_CHANGED', 'REGION_PREPARATION_STARTED', 'REGION_ACTIVATED', 'FRONTIER_CHANGED', 'CAPACITY_WARNING',
  'SUSPICIOUS_GROWTH', 'MANUAL_OVERRIDE', 'ALLOCATION_FAILED', 'NORMALIZED', 'TRANSACTION_CONFLICT', 'SIM'];

/* Phase I is the deployed default (docs, section 18): metrics, the ledger, the state and the log, and nothing a player
   can see. allocate, enforce, activate and announce each wait for their own switch. */
export const EFO_DEFAULTS = {
  /* the flags */
  monitor: true, shadow: false, allocate: false, enforce: false, activate: false, announce: false, dryRun: false,
  /* the mode bands, in valid foundings in the five minute window */
  elevated: 10, surge: 25, breakout: 50, hypergrowth: 100,
  cooldown: 60, stabilize: 2,
  /* the allocation weights, renormalised over the factors a region has (scoreOf) */
  wLand: 35, wDensity: 25, wCapacity: 20, wPressure: 15, wPerf: 5,
  /* room, the occupancy thresholds, the prediction and the density band */
  cap: 250, prepareAt: 80, redirectAt: 90, leadTime: 15, horizon: 15, safety: 20, minSamples: 3,
  bandLow: 30, bandHigh: 70, pressureRef: 10,
  /* regions that may be prepared or opened in one run, a mode */
  prepNormal: 0, prepElevated: 1, prepSurge: 1, prepBreakout: 2, prepHypergrowth: 3,
  /* suspicious growth: the window it needs before it says anything, the concentrations that count, and the score that files an alert */
  susN: 10, susAcct: 2, susIp: 5, susVia: 60, susErr: 20, susAlert: 60,
};
/* every value's limits. A malformed configuration document can never widen a threshold: anything missing or out of
   range falls back to the default, exactly as alertConfig() does for the alerts job. */
export const EFO_LIMITS = {
  elevated: [1, 100000], surge: [2, 100000], breakout: [3, 100000], hypergrowth: [4, 100000],
  cooldown: [0, 1440], stabilize: [1, 12],
  wLand: [0, 100], wDensity: [0, 100], wCapacity: [0, 100], wPressure: [0, 100], wPerf: [0, 100],
  cap: [1, 100000], prepareAt: [10, 100], redirectAt: [10, 100], leadTime: [0, 240], horizon: [0, 240], safety: [0, 500], minSamples: [0, 10000],
  bandLow: [1, 99], bandHigh: [1, 99], pressureRef: [1, 100000],
  prepNormal: [0, 64], prepElevated: [0, 64], prepSurge: [0, 64], prepBreakout: [0, 64], prepHypergrowth: [0, 64],
  susN: [1, 100000], susAcct: [1, 10000], susIp: [1, 10000], susVia: [1, 100], susErr: [1, 100], susAlert: [1, 100],
};
export const EFO_FLAGS = ['monitor', 'shadow', 'allocate', 'enforce', 'activate', 'announce', 'dryRun'];

const num = v => typeof v === 'number' && Number.isFinite(v) ? v : 0;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const unit = v => clamp(num(v), 0, 1);
const txt = (v, n) => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '';
const pc1 = v => Math.round(v * 1000) / 10;
const r1 = v => Math.round(v * 10) / 10;
const r2 = v => Math.round(v * 100) / 100;
/* the middle of three, which discards a single spike or a single gap with no smoothing constant to tune */
export const median3 = (a, b, c) => [num(a), num(b), num(c)].sort((x, y) => x - y)[1];

/* the configuration as stored, every value within its limits. The bands stay in order (each at least one above the one
   below it) and the density band stays the right way round, so no document can make a mode unreachable. */
export function efoConfig(raw) {
  const c = { ...EFO_DEFAULTS }, r = raw && typeof raw === 'object' ? raw : {};
  for (const [k, [lo, hi]] of Object.entries(EFO_LIMITS)) if (typeof r[k] === 'number' && Number.isFinite(r[k])) c[k] = clamp(Math.round(r[k] * 100) / 100, lo, hi);
  for (const k of EFO_FLAGS) if (typeof r[k] === 'boolean') c[k] = r[k];
  let floor = 1;
  for (const k of ['elevated', 'surge', 'breakout', 'hypergrowth']) { c[k] = Math.max(c[k], floor); floor = c[k] + 1; }
  if (c.bandLow > c.bandHigh) { c.bandLow = EFO_DEFAULTS.bandLow; c.bandHigh = EFO_DEFAULTS.bandHigh; }
  return c;
}
/* the room a region has: its own in the game's data, or the configured default */
export const capOf = (R, cfg) => Math.max(1, Math.round(num(R && R.cap) > 0 ? R.cap : cfg.cap));
/* how many regions a run may prepare or open in this mode */
export const maxPrep = (mode, cfg) => cfg['prep' + mode.charAt(0).toUpperCase() + mode.slice(1)] ?? 0;
export const modeRank = m => Math.max(0, MODES.indexOf(m));

/* ── the windows ──
   One bounded query a run gives every window and every per region split. `found` is the ledger newest first,
   [{reg, at, rg, ac, via, ip0}]; `max` is the limit it was read with, so a saturated hour can be told from a quiet one. */
export function windows(found, now, max = EFO_WINDOW_MAX) {
  const rows = (Array.isArray(found) ? found : []).filter(f => f && typeof f.reg === 'string' && num(f.at) > 0 && num(f.at) <= now + MIN);
  const w = { m1: 0, m5: 0, m15: 0, m60: 0 }, reg = {};
  let oldest = rows.length ? Infinity : 0;
  for (const f of rows) {
    const age = now - num(f.at);
    if (num(f.at) < oldest) oldest = num(f.at);
    const r = reg[f.reg] || (reg[f.reg] = { m1: 0, m5: 0, m15: 0, m60: 0 });
    if (age < 60 * MIN) { w.m60++; r.m60++; } else continue;
    if (age < 15 * MIN) { w.m15++; r.m15++; }
    if (age < 5 * MIN) { w.m5++; r.m5++; }
    if (age < MIN) { w.m1++; r.m1++; }
  }
  /* the hour is saturated: the rate is taken over the span the page actually covers, which understates nothing */
  const trunc = rows.length >= max && oldest > now - HOUR;
  const span = trunc ? Math.max(MIN, now - oldest) : HOUR;
  return { w, reg, oldest: oldest === Infinity ? 0 : oldest, trunc, span, read: rows.length };
}
/* the rates of a window, in foundings a minute, and the acceleration: a difference between two windows rather than a
   derivative of a noisy series, so one quiet minute cannot swing it */
export function rates(W) {
  const spanMin = Math.max(1, W.span / MIN);
  const r5 = W.w.m5 / 5, r15 = W.w.m15 / 15, r60 = W.trunc ? W.read / spanMin : W.w.m60 / 60;
  return { r1: W.w.m1, r5, r15, r60, acc: (r5 - r15) / 5 };
}
/* a region's rates, and the effective rate prediction uses: the median of the three, and zero below minSamples in the
   hour, where a rate from one or two foundings would say nothing */
export function regRates(rw, cfg, W) {
  const m = rw || { m1: 0, m5: 0, m15: 0, m60: 0 };
  const spanMin = Math.max(1, W.span / MIN);
  const r5 = m.m5 / 5, r15 = m.m15 / 15, r60 = W.trunc ? m.m60 / spanMin : m.m60 / 60;
  return { r5, r15, r60, eff: m.m60 < cfg.minSamples ? 0 : median3(r5, r15, r60) };
}

/* ── the modes ──
   The five minute window decides the mode. The other windows are context on the dashboard and in the log. */
export function modeOf(f5, cfg) {
  const n = num(f5);
  return n >= cfg.hypergrowth ? 'hypergrowth' : n >= cfg.breakout ? 'breakout' : n >= cfg.surge ? 'surge' : n >= cfg.elevated ? 'elevated' : 'normal';
}
/* the lower edge of a mode's band: the count a run must fall below before a downgrade is even considered */
export const bandLowOf = (mode, cfg) => mode === 'normal' ? 0 : cfg[mode];
/* An upgrade takes effect on the run that sees it. A downgrade needs the count below the band for `stabilize`
   consecutive runs, `cooldown` minutes since the mode last changed, and no region in a capacity critical state.
   Capacity protection never waits for any of this (it is applied in evaluate before the mode is consulted). */
export function modeStep({ mode, modeSince, calm }, f5, cfg, now, critical) {
  const cur = MODES.includes(mode) ? mode : 'normal', want = modeOf(f5, cfg);
  if (modeRank(want) > modeRank(cur)) return { mode: want, modeSince: now, modeFrom: cur, calm: 0, changed: true, why: 'the five minute window reached ' + f5 };
  const below = num(f5) < bandLowOf(cur, cfg);
  const kept = below ? num(calm) + 1 : 0;
  if (!below || modeRank(want) >= modeRank(cur)) return { mode: cur, modeSince: num(modeSince), modeFrom: '', calm: kept, changed: false, why: '' };
  if (kept < cfg.stabilize) return { mode: cur, modeSince: num(modeSince), modeFrom: '', calm: kept, changed: false, why: 'quiet for ' + kept + ' of ' + cfg.stabilize + ' runs' };
  if (num(modeSince) && now - num(modeSince) < cfg.cooldown * MIN) return { mode: cur, modeSince: num(modeSince), modeFrom: '', calm: kept, changed: false, why: 'the cooldown has ' + Math.ceil((cfg.cooldown * MIN - (now - num(modeSince))) / MIN) + ' minutes left' };
  if (critical) return { mode: cur, modeSince: num(modeSince), modeFrom: '', calm: kept, changed: false, why: 'a region is at capacity' };
  return { mode: want, modeSince: now, modeFrom: cur, calm: 0, changed: true, why: 'growth settled for ' + kept + ' runs' };
}

/* ── the scoring factors ──
   Each normalises to 0..1 before any weight is applied. `land` is null where no baked land figure exists for the
   region yet, which disables that factor for it and renormalises the rest (scoreOf). */
export function factors(R, cfg) {
  const cap = capOf(R, cfg), active = Math.max(0, num(R.active)), occ = active / cap;
  const lo = cfg.bandLow / 100, hi = cfg.bandHigh / 100;
  const land = num(R.land) > 0 ? unit(1 - num(R.claimed) / num(R.land)) : null;
  /* the factor that keeps regions sociable: an empty region is not preferred merely for being empty */
  const density = occ < lo ? unit(occ / lo) : occ <= hi ? 1 : unit((1 - occ) / (1 - hi));
  const capacity = unit((cap - active) / cap);
  /* what stops a surge piling into one region: pressureRef foundings into it in 15 minutes takes this to zero */
  const pressure = unit(1 - Math.min(1, num(R.r15m) / cfg.pressureRef));
  return { land, density, capacity, pressure, perf: null, occ, cap, active };
}
/* the score in 0..100, over the factors this region has. The weight of a factor with nothing to measure is shared out
   over the others, so a region without a land figure is neither rewarded nor punished for the gap. */
export function scoreOf(f, cfg) {
  const live = [['land', cfg.wLand], ['density', cfg.wDensity], ['capacity', cfg.wCapacity], ['pressure', cfg.wPressure], ['perf', cfg.wPerf]]
    .filter(([k]) => f[k] !== null && f[k] !== undefined);
  const total = live.reduce((s, [, w]) => s + w, 0);
  if (!total) return { score: 0, parts: {} };
  const parts = {};
  let score = 0;
  for (const [k, w] of live) { const share = w / total; parts[k] = { share: pc1(share), v: r2(f[k]), points: r1(100 * share * f[k]) }; score += share * f[k]; }
  return { score: r1(100 * score), parts };
}
/* the words the brief asks for beside a decision, built from the same numbers */
export const landWord = v => v === null || v === undefined ? 'Unmeasured' : v > 0.5 ? 'Healthy' : v > 0.2 ? 'Limited' : 'Scarce';
export const pressureWord = v => v > 0.66 ? 'Low' : v > 0.33 ? 'Moderate' : 'High';
export function whyOf(R, f, score, mode) {
  return ['Selected region: ' + txt(R.name || R.id, 60), 'EFO mode: ' + (MODE_NAME[mode] || mode), 'Allocation score: ' + r1(score),
    'Available capacity: ' + Math.max(0, f.cap - f.active), 'Settlement availability: ' + landWord(f.land), 'Recent founding pressure: ' + pressureWord(f.pressure)].join('\n');
}

/* ── the lifecycle ──
   Derived from what the database already holds plus the preparation mark, so nothing here can disagree with
   regionStatus. A region is never closed because growth slowed: limited and full change only where newcomers are
   sent, and nothing at all for the nations already there. */
export function stateOf(R, f, cfg, frontier) {
  if (dormantOf(R)) return R.prep ? 'preparing' : 'dormant';
  if (R.enabled === false) return 'suspended';
  if (f.occ >= 1) return 'full';
  if (f.occ * 100 >= cfg.redirectAt) return 'limited';
  if (R.id === frontier) return 'frontier';
  return f.occ * 100 >= cfg.bandLow ? 'thriving' : 'open';
}
/* what a player is shown beside a region, in the game's own words */
export const LABEL_WORD = { open: 'Open for settlement', frontier: 'Recommended frontier', thriving: 'Thriving region', limited: 'Limited settlement capacity', full: 'Fully settled' };
export const labelOf = st => st === 'frontier' ? 'frontier' : st === 'thriving' ? 'thriving' : st === 'limited' ? 'limited' : st === 'full' ? 'full' : st === 'open' ? 'open' : '';

/* ── predicting exhaustion ── */
export function ttcOf(f, eff) { const remaining = Math.max(0, f.cap - f.active); return num(eff) > 0 ? remaining / eff : Infinity; }
/* preparation starts at the lead time or the occupancy threshold, whichever comes first */
export const prepareDue = (f, ttc, cfg) => ttc <= cfg.leadTime || f.occ * 100 >= cfg.prepareAt;
/* How many dormant regions this run should take on, from the trusted rate: the demand of the lead time plus the
   horizon with a safety buffer, against the room the open regions still have. maxPrep holds a temporary spike to one
   region in Surge, so a spike cannot open every dormant region at once. */
export function expansion({ worldEff, available, cap, dormant, mode, cfg }) {
  const demand = Math.max(0, num(worldEff)) * (cfg.leadTime + cfg.horizon) * (1 + cfg.safety / 100);
  const needed = Math.max(0, Math.ceil((demand - Math.max(0, num(available))) / Math.max(1, cap)));
  const opened = Math.min(needed, Math.max(0, num(dormant)), maxPrep(mode, cfg));
  return { demand: r1(demand), needed, opened, short: Math.max(0, needed - opened) };
}

/* ── suspicious growth ──
   Signals from what the server already has. Nothing fingerprints a browser and nothing identifies a person: the
   address and the account reach the ledger only as salted eight character hashes (functions/efo.js), which group
   requests without storing either and cannot be turned back into one.
   Three rules hold this honest: a guest is not a bot, suspicion restrains expansion and never capacity, and nothing
   here ever bans, hides or refuses a player. */
export function suspicion(rows, cfg, { errShare = 0, banned = 0 } = {}) {
  const L = Array.isArray(rows) ? rows : [], n = L.length;
  const out = { score: 0, why: [], n, rg: 0, parts: {}, flagged: new Set() };
  if (!n) return out;
  const by = (k, def) => { const m = new Map(); for (const f of L) { const v = txt(f[k], 40) || def; if (v) m.set(v, (m.get(v) || 0) + 1); } return m; };
  const ips = by('ip0', ''), accts = by('ac', ''), vias = by('via', '');
  const rg = L.filter(f => f.rg === 1 || f.rg === true).length;
  out.rg = pc1(rg / n);
  /* the clusters: foundings from one address group or one account beyond what a person founds. Their rows are the ones
     the trusted rate leaves out. */
  const hotIp = new Set([...ips].filter(([, c]) => c > cfg.susIp).map(([k]) => k));
  const hotAc = new Set([...accts].filter(([, c]) => c > cfg.susAcct).map(([k]) => k));
  for (const f of L) if ((f.ip0 && hotIp.has(f.ip0)) || (f.ac && hotAc.has(f.ac))) out.flagged.add(f);
  if (n < cfg.susN) { out.parts = {}; return out; }     /* too small a window to say anything */
  const shareIn = set => [...L].filter(f => (f.ip0 && set.has(f.ip0)) || (f.ac && set.has(f.ac))).length / n;
  const topShare = m => Math.max(0, ...[...m.values()]) / n;
  const sig = {
    addr: { w: 35, v: unit(shareIn(hotIp)), say: v => 'the same address group founded ' + Math.round(v * n) + ' of ' + n },
    acct: { w: 30, v: unit(shareIn(hotAc)), say: v => 'the same account founded ' + Math.round(v * n) + ' of ' + n },
    chan: { w: 15, v: unit((topShare(vias) * 100 - cfg.susVia) / Math.max(1, 100 - cfg.susVia)), say: () => 'one recruiting channel brought ' + Math.round(topShare(vias) * 100) + ' per cent' },
    /* a ban's sign-ins coming back (refuseBannedIdentity already refuses them): ten in the window is the whole signal */
    ban: { w: 15, v: unit(num(banned) / 10), say: () => num(banned) + ' foundings from a banned account’s sign-in were refused' },
    /* guests are not bots: Edictum founds guests by design, so this counts only where almost nobody has a sign-in */
    guest: { w: 5, v: unit((5 - out.rg) / 5), say: () => 'only ' + r1(out.rg) + ' per cent had a linked sign-in' },
    errs: { w: 5, v: unit((num(errShare) - cfg.susErr) / Math.max(1, 100 - cfg.susErr)), say: () => r1(num(errShare)) + ' per cent of players had a save error' },
  };
  const total = Object.values(sig).reduce((s, x) => s + x.w, 0);
  let score = 0;
  for (const [k, x] of Object.entries(sig)) {
    out.parts[k] = { v: r2(x.v), points: r1(100 * x.w / total * x.v) };
    score += x.w / total * x.v;
    if (x.v > 0.2) out.why.push(x.say(x.v));
  }
  out.score = Math.round(clamp(100 * score, 0, 100));
  return out;
}
/* the foundings the expansion arithmetic may believe: the window without the flagged clusters, so a flood cannot talk
   EFO into opening regions. Occupancy and the hard limit always use the real count, because those nations are there. */
export function trustedWindows(found, susp, now, max) {
  const keep = (Array.isArray(found) ? found : []).filter(f => !susp.flagged.has(f));
  return windows(keep, now, max);
}

/* ── the run ──
   Everything above, in order, over one snapshot:
     { now, cfg, prev, regions: [{id, name, cap, order, soon, enabled, mode, active, online, claimed, land,
       alloc, prio, prep}], found: [{reg, at, rg, ac, via, ip0}], h24, max, errShare, banned }
   The answer is the new state, what to do, the log lines and the labels. It writes nothing and asks nothing. */
export function evaluate(snap) {
  const now = num(snap.now) || 0, cfg = snap.cfg && snap.cfg.wLand !== undefined ? snap.cfg : efoConfig(snap.cfg);
  const prev = snap.prev && typeof snap.prev === 'object' ? snap.prev : {};
  const list = (Array.isArray(snap.regions) ? snap.regions : []).map((R, i) => ({ order: i, ...R }));
  const max = num(snap.max) || EFO_WINDOW_MAX;
  const W = windows(snap.found, now, max), V = rates(W);
  const susp = suspicion((Array.isArray(snap.found) ? snap.found : []).filter(f => now - num(f.at) < HOUR), cfg, { errShare: snap.errShare, banned: snap.banned });
  const T = trustedWindows(snap.found, susp, now, max), TV = rates(T);
  const log = [];

  /* every region, measured and scored */
  const regions = {}, rows = [];
  for (const R of list) {
    const rw = W.reg[R.id] || null, f = factors({ ...R, r15m: rw ? rw.m15 : 0 }, cfg);
    const rr = regRates(rw, cfg, W), { score, parts } = scoreOf(f, cfg);
    const ttc = ttcOf(f, rr.eff);
    rows.push({ R, f, rr, score, parts, ttc });
  }
  /* the frontier an admin designated is an input, never overwritten (frontierSet; a state from before it, 30 December
     2026, has only frontierBy): it holds while that region can take nations. While it cannot, the engine recommends
     another and keeps the designation, so the region is the frontier again by itself once it can */
  const pick = rows.filter(x => eligible(x, cfg));
  const ordered = pick.slice().sort((a, b) => tierOf(a, cfg) - tierOf(b, cfg) || num(b.R.prio) - num(a.R.prio) || b.score - a.score || b.f.active - a.f.active || a.R.order - b.R.order);
  const set = designated(prev), held = set && pick.some(x => x.R.id === set.reg) ? set.reg : '';
  const wait = set && !held ? waitOf(byId(rows, set.reg)) : '';
  const frontier = held || (ordered[0] ? ordered[0].R.id : '');
  const frontierBy = held ? 'admin' : frontier ? 'efo' : '';

  /* capacity, which never waits for a mode, a cooldown or a flag */
  const openRooms = rows.filter(x => !dormantOf(x.R) && x.R.enabled !== false);
  const worldActive = openRooms.reduce((s, x) => s + x.f.active, 0), worldCap = openRooms.reduce((s, x) => s + x.f.cap, 0);
  const available = pick.reduce((s, x) => s + Math.max(0, x.f.cap - x.f.active), 0);
  const dormant = rows.filter(x => dormantOf(x.R));
  const critical = !pick.length || available <= 0;
  const capCap = rows.length ? Math.max(...rows.map(x => x.f.cap)) : cfg.cap;
  const exp = expansion({ worldEff: TV.r5, available, cap: capCap, dormant: dormant.length, mode: MODES.includes(prev.mode) ? prev.mode : 'normal', cfg });

  /* the mode, after the capacity picture is known (a region at capacity holds a downgrade back) */
  const step = modeStep({ mode: prev.mode, modeSince: prev.modeSince, calm: prev.calm }, W.w.m5, cfg, now, critical || rows.some(x => x.f.occ >= 1));
  if (step.changed) log.push({ k: 'MODE_CHANGED', from: step.modeFrom, to: step.mode, ti: 'Mode ' + (MODE_NAME[step.modeFrom] || step.modeFrom) + ' to ' + MODE_NAME[step.mode], x: step.why + '. ' + W.w.m5 + ' foundings in five minutes, ' + W.w.m60 + ' in the hour.' });
  if (step.changed && modeRank(step.mode) < modeRank(step.modeFrom)) log.push({ k: 'NORMALIZED', ti: 'Growth settled to ' + MODE_NAME[step.mode], x: 'The five minute window held below ' + bandLowOf(step.modeFrom, cfg) + ' for ' + cfg.stabilize + ' runs.' });
  const mode = step.mode;
  /* the expansion arithmetic again, now in the mode this run is actually in */
  const plan = expansion({ worldEff: TV.r5, available, cap: capCap, dormant: dormant.length, mode, cfg });

  /* Preparation and opening. A dormant region is taken on when the arithmetic above asks for one, or when no eligible
     region is left below prepareAt, which is when there is nowhere comfortable for a newcomer to go. A single region
     filling up is not a reason on its own: Edictum has 26 open regions, so the answer to one of them running out is
     to move the frontier to another, which the allocation order above has already done. */
  const comfy = pick.filter(x => x.f.occ * 100 < cfg.prepareAt).length;
  const want = Math.max(plan.opened, !comfy ? Math.min(1, dormant.length, maxPrep(mode, cfg)) : 0);
  const queue = dormant.slice().sort((a, b) => num(b.R.prio) - num(a.R.prio) || a.R.order - b.R.order);
  const prepare = [], activate = [];
  for (const x of queue.slice(0, want)) {
    const since = num(x.R.prep);
    if (!since) prepare.push(x.R.id);
    else if (now - since >= cfg.leadTime * MIN) activate.push(x.R.id);
  }
  for (const id of prepare) log.push({ k: 'REGION_PREPARATION_STARTED', reg: id, ti: nameOf(rows, id) + ' is being prepared', x: 'The lead time is ' + cfg.leadTime + ' minutes. ' + plan.needed + ' region' + (plan.needed === 1 ? '' : 's') + ' needed, ' + Math.round(available) + ' places left in the open regions.' });
  for (const id of activate) log.push({ k: 'REGION_ACTIVATED', reg: id, ti: nameOf(rows, id) + ' opens', x: 'Prepared ' + Math.round((now - num(byId(rows, id).R.prep)) / MIN) + ' minutes ago.' });

  /* the frontier moving, the capacity warning and suspicion */
  if (frontier !== txt(prev.frontier, 40)) log.push({ k: 'FRONTIER_CHANGED', reg: frontier, from: txt(prev.frontier, 40), to: frontier, ti: 'The frontier is ' + (frontier ? nameOf(rows, frontier) : 'nowhere'), x: frontier ? (held ? 'An admin designated it.' : (set ? nameOf(rows, set.reg) + ', which an admin designated, ' + wait + '. ' : '') + scoreLine(byId(ordered, frontier))) : 'No region can take a new nation.' });
  const warn = critical && !plan.opened && !prepare.length ? 'critical' : plan.short > 0 ? 'short' : '';
  if (warn === 'critical') log.push({ k: 'CAPACITY_WARNING', ti: 'Every region is fully settled', x: worldActive + ' active nations in ' + openRooms.length + ' open regions, room for ' + worldCap + '. No dormant region is left to open.' });
  else if (warn === 'short') log.push({ k: 'CAPACITY_WARNING', ti: 'Growth is outrunning the room left', x: 'The next ' + (cfg.leadTime + cfg.horizon) + ' minutes want about ' + plan.demand + ' places and ' + Math.round(available) + ' are left. ' + plan.short + ' more region' + (plan.short === 1 ? '' : 's') + ' would be needed than can be opened.' });
  if (susp.score >= cfg.susAlert) log.push({ k: 'SUSPICIOUS_GROWTH', ti: 'Suspicious founding activity, score ' + susp.score, x: susp.why.join('; ').slice(0, 400) || 'Concentrated founding activity in the last hour.' });
  if (!pick.length && W.w.m5 > 0) log.push({ k: 'ALLOCATION_FAILED', ti: 'No region could be recommended', x: 'Every region is closed, suspended or full.' });

  /* the state document, and the labels every visitor reads from home/live */
  const labels = {};
  for (const x of rows) {
    const st = stateOf(x.R, x.f, cfg, frontier), lab = labelOf(st);
    if (lab) labels[x.R.id] = lab;
    regions[x.R.id] = {
      n: x.f.active, cap: x.f.cap, occ: pc1(x.f.occ), online: Math.max(0, num(x.R.online)), land: x.f.land === null ? null : r2(x.f.land),
      claimed: Math.max(0, num(x.R.claimed)), acres: num(x.R.land) || 0, r5: r2(x.rr.r5), r15: r2(x.rr.r15), r60: r2(x.rr.r60), eff: r2(x.rr.eff),
      ttc: Number.isFinite(x.ttc) ? Math.round(x.ttc) : null, state: st, score: x.score, parts: x.parts,
      why: whyOf(x.R, x.f, x.score, mode), prep: num(x.R.prep) || 0, prio: num(x.R.prio) || 0, alloc: x.R.alloc === 'off' ? 'off' : 'on',
      f15: (W.reg[x.R.id] || { m15: 0 }).m15, f60: (W.reg[x.R.id] || { m60: 0 }).m60,
    };
  }
  const point = { t: now, mode, f5: W.w.m5, frontier };
  const hist = (Array.isArray(prev.hist) ? prev.hist.filter(h => h && num(h.t) > now - DAY && num(h.t) < now) : []).concat(point).slice(-EFO_HIST);
  const state = {
    v: EFO_V, at: now, mode, modeSince: step.modeSince || now, modeFrom: step.modeFrom || txt(prev.modeFrom, 20) || '', calm: step.calm,
    frontier, frontierBy, frontierSet: set, frontierWait: wait, frozen: prev.frozen === true, trunc: W.trunc, read: W.read,
    w: { ...W.w, h24: Math.max(0, num(snap.h24)) }, tw: { ...T.w }, v5: r2(V.r5), v15: r2(V.r15), v60: r2(V.r60), tv5: r2(TV.r5), acc: r2(V.acc),
    world: { active: worldActive, cap: worldCap, available, open: openRooms.length, dormant: dormant.length, eff: r2(TV.r5), demand: plan.demand, needed: plan.needed, opened: plan.opened, short: plan.short, critical },
    susp: { score: susp.score, n: susp.n, rg: susp.rg, flagged: susp.flagged.size, why: susp.why.slice(0, 8), parts: susp.parts },
    regions, hist,
  };
  return { state, log, mode, frontier, labels, warn, alloc: ordered.map(x => x.R.id), prepare, activate, susp, plan, windows: W, rates: V, trusted: T,
    /* what the shadow flag records: the decision this run would have taken had the flags been on */
    shadow: { frontier, alloc: ordered.slice(0, 5).map(x => x.R.id), prepare, activate, mode } };
}
/* a region with no status document of its own and `soon` in the game's data, or one held as coming soon. The status
   document decides wherever there is one: `soon` stays in the game's data after an admin opens the region, so reading it
   then kept Condor Heights dormant, and never the frontier, with its doors open (regionClosed in functions/eligibility.js
   and regionEnabled in firestore.rules read it the same way) */
const dormantOf = R => R.enabled === true ? false : R.enabled === false ? R.mode === 'coming_soon' : !!R.soon;
/* the gate applied before scoring: closed, suspended, full, dormant or set aside by an admin takes a region out */
const eligible = (x, cfg) => !dormantOf(x.R) && x.R.enabled !== false && x.f.active < x.f.cap && x.R.alloc !== 'off';
/* what an admin designated: {reg, at, by}, or null; and why that region cannot be the frontier now */
const designated = p => { const s = p.frontierSet; return s && txt(s.reg, 40) ? { reg: txt(s.reg, 40), at: num(s.at), by: txt(s.by, 128) }
  : txt(p.frontierBy, 20) === 'admin' && txt(p.frontier, 40) ? { reg: txt(p.frontier, 40), at: num(p.frontierAt), by: txt(p.frontierActor, 128) } : null; };
const waitOf = x => !x || dormantOf(x.R) || x.R.enabled === false ? 'is closed' : x.f.active >= x.f.cap ? 'is full' : 'is set aside from automatic allocation';
/* a region at or above redirectAt is chosen only when no roomier one is eligible: automatic allocation is reduced
   there, not switched off, and nothing changes for the nations already in it */
const tierOf = (x, cfg) => x.f.occ * 100 >= cfg.redirectAt ? 1 : 0;
const byId = (rows, id) => rows.find(x => x.R.id === id) || null;
const nameOf = (rows, id) => { const x = byId(rows, id); return txt(x && x.R.name, 60) || id; };
const scoreLine = x => x ? 'Score ' + x.score + ', ' + Math.max(0, x.f.cap - x.f.active) + ' places left.' : '';

/* ── the simulator's scenarios (docs, section 16) ──
   The brief's eight, as fixtures: asserted in test/efo-rules.test.mjs and offered in the dashboard. Each is a founding
   count and a shape, turned into a snapshot by simSnapshot below, so the simulator runs the real engine. */
export const SCENARIOS = [
  { id: 'quiet', name: 'Quiet day', f5: 0, h: 5, want: 'normal', x: 'Five foundings an hour.' },
  { id: 'community', name: 'Community post', f5: 15, want: 'elevated', x: '15 foundings in five minutes.' },
  { id: 'reddit', name: 'Reddit exposure', f5: 40, want: 'surge', x: '40 foundings in five minutes.' },
  { id: 'youtube', name: 'YouTube coverage', f5: 80, want: 'breakout', x: '80 foundings in five minutes.' },
  { id: 'viral', name: 'Viral exposure', f5: 500, want: 'hypergrowth', x: '500 foundings in five minutes.' },
  { id: 'extreme', name: 'Extreme traffic', f5: 5000, want: 'hypergrowth', x: '5,000 foundings in five minutes: the window truncates and growth outruns the room that is left.' },
  { id: 'suspicious', name: 'Suspicious attempts', f5: 1000, accounts: 3, addresses: 2, want: 'hypergrowth', x: '1,000 foundings from a handful of accounts: high suspicion, a trusted rate near zero, no expansion.' },
  { id: 'normalize', name: 'Normalization', f5: 0, from: 'surge', since: 10, calm: 0, want: 'surge', x: 'Quiet after a surge: the downgrade waits for the stabilize runs and the cooldown.' },
];
/* a scenario as a snapshot: regions as they are, foundings spread evenly over the window, accounts and addresses as
   the scenario says. It mutates nothing and reaches nothing: this is why no simulator run can touch production data. */
export function simSnapshot(sc, { now, cfg, regions, prev = null } = {}) {
  const S = typeof sc === 'string' ? SCENARIOS.find(x => x.id === sc) : sc;
  if (!S) return null;
  const open = (regions || []).filter(R => !dormantOf(R) && R.enabled !== false);
  const f5 = Math.max(0, Math.round(num(S.f5))), hour = Math.max(f5 * 12, Math.round(num(S.h) || 0));
  const found = [];
  const nAcct = Math.max(0, Math.round(num(S.accounts) || 0)), nAddr = Math.max(0, Math.round(num(S.addresses) || 0));
  for (let i = 0; i < Math.min(hour, EFO_WINDOW_MAX); i++) {
    /* the five minute window first, then the rest of the hour behind it */
    const at = i < f5 ? now - Math.floor(i / Math.max(1, f5) * 5 * MIN) - 1 : now - 5 * MIN - Math.floor((i - f5) / Math.max(1, hour - f5) * 55 * MIN) - 1;
    const R = open[i % Math.max(1, open.length)] || { id: 'meridian' };
    found.push({ reg: R.id, at, rg: nAcct ? 0 : i % 3 === 0 ? 0 : 1, ac: nAcct ? 'a' + (i % nAcct) : 'a' + i, ip0: nAddr ? 'i' + (i % nAddr) : 'i' + i, via: '' });
  }
  return { now, cfg, max: EFO_WINDOW_MAX, h24: hour * 24, errShare: 0, banned: 0, regions,
    prev: prev || { mode: S.from || 'normal', modeSince: S.since ? now - S.since * MIN : now, calm: num(S.calm), frontier: '', hist: [] }, found };
}
