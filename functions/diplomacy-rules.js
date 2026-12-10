/* Diplomatic Relations (docs/diplomatic-relations.md): the rules both sides keep. The server (functions/diplomacy.js)
   enforces them; the game keeps a copy as FA_RULES (game/edictum.html, section "Diplomatic Relations"), and
   test/fa-rules.test.mjs fails if the two differ.

   A diplomatic relationship joins two alliances of the same type, in any eligible regions (their own included). Each
   alliance holds at most one active relationship per region: its slot for that region (alliances/{aid}.dp {reg: rid})
   names the relationship. There is no other limit, so the number grows with the regions. Pending requests reserve
   nothing; acceptance checks everything again in its transaction. */

/* how long a request, the fields' lengths, pacing and the anti-spam limits */
export const FA_LIMITS = {
  intro: 600, reason: 300, chat: 1000, topicTitle: 100, topic: 5000, reply: 3000, cqTitle: 120, cq: 6000, catName: 40,
  /* requests: open at once from one alliance, sent by one alliance in a UTC day, and the wait after a decline before
     the same alliance may ask the same alliance again */
  reqOpen: 6, reqDay: 10, reqAgain: 7 * 86400000,
  /* the shared channel: one line every chatGap, at most chatHour in any hour (per player) */
  chatGap: 4000, chatHour: 60,
  /* the shared forum: one post every forumGap, at most forumHour in any hour (per player) */
  forumGap: 15000, forumHour: 30,
  /* pinned messages in a channel, categories on a board (the six first ones included), followers notified per reply */
  pins: 5, cats: 12, follow: 60,
  /* an alliance is active while its daily tally (functions/alliances.js alTally, asked by any member's game) is this
     recent */
  active: 10 * 86400000,
  /* the directory is cached this long on each server instance */
  dirCache: 3 * 60000
};

/* the six categories every diplomatic forum starts with (representatives may add up to FA_LIMITS.cats) */
export const FA_CATS = [
  ['gen', 'General Diplomacy'], ['treaty', 'Treaties and Agreements'], ['coop', 'International Cooperation'],
  ['culture', 'Cultural Exchange'], ['summit', 'International Summits'], ['events', 'Events and Competitions']
];

/* the communique templates (the game fills in each one's opening words) */
export const FA_TEMPLATES = ['friend', 'understanding', 'culture', 'neutral', 'summit', 'joint', 'protest', 'science', 'sport', 'custom'];

/* a communique's states: drafted by one side, awaiting the other, approved by both, published, or closed */
export const FA_CQ_STATES = ['draft', 'await', 'approved', 'published', 'rejected', 'withdrawn', 'archived'];
export const FA_CQ_OPEN = ['draft', 'await', 'approved'];

/* the reactions on a channel line (the alliance channel's eight) and on a forum post (the Community Board's four) */
export const FA_REACT = ['hear', 'ha', 'bravo', 'shame', 'fire', 'love', 'wow', 'hmm'];
export const FA_FREACT = ['up', 'heart', 'tada', 'think'];

/* the anniversaries a relationship marks: these days, then every year after the first */
export const FA_ANNIV = [7, 30, 100, 180, 365];
export function faAnnivDue(days, last) {
  const d = Math.floor(Number(days) || 0), l = Math.floor(Number(last) || 0);
  let due = 0;
  for (const m of FA_ANNIV) if (d >= m && m > l) due = m;
  if (d >= 730) { const y = Math.floor(d / 365) * 365; if (y > l) due = Math.max(due, y); }
  return due;
}

/* why a relationship ended: severed by a leader, the alliances' types no longer match, an alliance dissolved or merged
   away, an administrator ended it, or an alliance's record was gone (repaired) */
export const FA_ENDS = ['severed', 'type', 'disband', 'merge', 'admin', 'gone'];

/* the achievements' thresholds (game: achDef 'fa-*') */
export const FA_ACH = {
  regionsMember: [3, 5], regionsRep: [10, 15, 20], days: [30, 100, 365], negotiate: 5,
  /* a forum post counts when it has this many characters, and the Pen needs this many on this many different days */
  penChars: 40, penPosts: 10, penDays: 3,
  /* a member counts towards the regions achievements once it has served this long in the alliance */
  serve: 7 * 86400000
};

/* the canonical key of a pair of alliances, the same whichever asks first */
export const faPairKey = (a, b) => (a < b ? a + '~' + b : b + '~' + a);

/* an alliance's slots: {region: relationship id} */
export const faSlots = A => (A && A.dp && typeof A.dp === 'object' && !Array.isArray(A.dp) ? A.dp : {});
/* is alliance A's slot for region reg free (or already held by rid itself)? */
export const faSlotFree = (A, reg, rid) => { const s = faSlots(A)[reg]; return !s || (!!rid && s === rid); };
/* the regions an alliance's relationships reach, and how many slots are left of the eligible regions */
export const faRegionsOf = A => Object.keys(faSlots(A)).filter(r => faSlots(A)[r]);

/* is an alliance active: it has members and its last tally is recent */
export const faActive = (A, now) => !!A && !!A.mem && Object.keys(A.mem).length > 0 && now - (Number(A.tt) || Number(A.t) || 0) < FA_LIMITS.active;

/* every reason two alliances cannot establish relations, as codes, first the most fundamental; [] when they can.
   A and B are the alliances' records (with their ids in aid and bid), ok(reg) says whether a region is eligible */
export function faWhyNot(A, aid, B, bid, now, ok) {
  const out = [];
  if (!A || !B) return ['fa_missing'];
  if (aid === bid) return ['fa_self'];
  if ((A.ty || 'def') !== (B.ty || 'def')) out.push('fa_type');
  if (!faActive(A, now)) out.push('fa_inactive_us');
  if (!faActive(B, now)) out.push('fa_inactive_them');
  if (!ok(A.reg)) out.push('fa_region_us');
  if (!ok(B.reg)) out.push('fa_region_them');
  if (!faSlotFree(A, B.reg)) out.push('fa_slot_us');
  if (!faSlotFree(B, A.reg)) out.push('fa_slot_them');
  return out;
}

/* how a communique's words are compared, so the same statement is not published twice for one relationship */
export const faNorm = s => String(s || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
