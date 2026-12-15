/* The rules of an alliance that the server and the game must agree on: its renown levels, its member places, its
   projects and their costs. game/edictum.html keeps the same tables (AL_RULES, in "alliances rebuilt"), and
   test/alliances.test.mjs checks that the two copies match. */
export const AL_TYPES = ['def', 'trade', 'culture', 'research'];
export const AL_ACCESS = ['open', 'apply', 'invite'];
export const AL_RES = ['food', 'timber', 'iron', 'oil', 'goods'];
/* renown needed for each level: level 1 at 0, level 10 at 7,500 */
export const AL_LEVELS = [0, 100, 250, 500, 900, 1500, 2400, 3600, 5200, 7500];
export const AL_OFFICERS = 5;
/* founding an alliance needs this many million people (the saved pop); the game's FEATURE_AT.alli says the same */
export const AL_FOUND_POP = 7.5;
/* projects: the most levels, the alliance level each one needs, and what each costs from the treasury */
export const AL_PROJECTS = {
  hall: { max: 3, lv: [1, 3, 5], cost: [{ timber: 40, goods: 30 }, { timber: 80, goods: 60 }, { timber: 140, goods: 100 }] },
  granary: { max: 3, lv: [1, 3, 6], cost: [{ food: 60, timber: 20 }, { food: 120, timber: 40 }, { food: 200, timber: 70 }] },
  market: { max: 2, lv: [2, 4], cost: [{ goods: 60, food: 40 }, { goods: 120, food: 80 }] },
  fleet: { max: 2, lv: [2, 5], cost: [{ iron: 50, timber: 40 }, { iron: 100, timber: 80 }] },
  arsenal: { max: 3, lv: [3, 5, 7], cost: [{ iron: 60, oil: 30 }, { iron: 120, oil: 60 }, { iron: 190, oil: 100 }] },
  embassy: { max: 1, lv: [2], cost: [{ goods: 50, timber: 50 }] },
  beacon: { max: 3, lv: [2, 4, 6], cost: [{ timber: 50, iron: 40 }, { timber: 100, iron: 80 }, { timber: 160, iron: 130 }] },
  academy: { max: 3, lv: [3, 5, 8], cost: [{ goods: 70, oil: 30 }, { goods: 140, oil: 60 }, { goods: 220, oil: 100 }] },
  chronicle: { max: 3, lv: [2, 4, 7], cost: [{ goods: 40, food: 50 }, { goods: 90, food: 100 }, { goods: 150, food: 170 }] },
  exchange: { max: 2, lv: [3, 6], cost: [{ goods: 80, food: 40 }, { goods: 160, food: 80 }] },
  theatre: { max: 2, lv: [2, 5], cost: [{ goods: 60, timber: 40 }, { goods: 120, timber: 80 }] },
  observatory: { max: 2, lv: [2, 5], cost: [{ goods: 60, iron: 40 }, { goods: 120, iron: 80 }] },
  cipher: { max: 1, lv: [4], cost: [{ goods: 90, oil: 50 }] }
};
/* the type of alliance each project belongs to ('' for every type): one built by an alliance of another type (built
   before its type changed) stays built, and works again if the type comes back */
export const AL_TY_PJ = { hall: '', chronicle: '', arsenal: 'def', beacon: 'def', fleet: 'def', market: 'trade', granary: 'trade', exchange: 'trade',
  embassy: 'culture', theatre: 'culture', academy: 'research', observatory: 'research', cipher: 'research' };
/* seats: a nation belongs to at most one alliance of each type, and to as many alliances as its people allow: the
   first two at any size, the third at 7.5 million and the fourth at 10 million (the saved pop) */
export const AL_SEAT_POP = [0, 0, 7.5, 10];
export const alSeats = pop => AL_SEAT_POP.filter(p => (Number(pop) || 0) >= p - 1e-6).length;
/* an alliance that takes a type some members already hold elsewhere: each of them leaves one of the two within a
   week (the seat stays with the alliance they were in first), or leaves the one that changed. A type changes at most
   once a week, by the members' vote over two days (at once in an alliance of one player). */
export const AL_CLASH = 7 * 86400000, AL_VOTE = 2 * 86400000, AL_TYPE_WAIT = 7 * 86400000;
/* a customs union (1 December 2026): the levels, in percent, a trade bloc's common tariff may be set at (ctl on the
   alliance doc; a bloc that set its tariff before levels existed counts as 20). Members' imports from outsiders pay
   it, and deals between a member and an outsider flow half of it less. */
export const AL_CT_LEVELS = [10, 20, 30];
/* renown each type earns its own way: its kind of shared activity counts this many times over in the daily tally */
export const AL_XP_TY = { def: { battle: 2, call: 2 }, trade: { deal: 2 }, culture: { gift: 2 }, research: { active: 2 } };
/* a research accord's joint studies: paid from the treasury, one at a time, for AL_STUDY_DAYS (two more for each
   level of the Joint Observatory); each earns the accord AL_XP.study renown when it starts */
export const AL_STUDIES = {
  agri: { cost: { food: 120, goods: 40 } }, eng: { cost: { goods: 100, timber: 60 } }, war: { cost: { iron: 90, oil: 40 } },
  logi: { cost: { goods: 80, food: 60 } }, crypt: { cost: { goods: 70, oil: 50 } }
};
export const AL_STUDY_DAYS = 7;
export const alLevel = xp => { let l = 1; for (let i = 0; i < AL_LEVELS.length; i++) if ((xp || 0) >= AL_LEVELS[i]) l = i + 1; return l; };
/* member places: 15 at level 1, two more a level, two more for each level of the Alliance Hall (computer members count) */
export const AL_PLACES = 15;
export const alPlaces = (xp, pj) => AL_PLACES + 2 * (alLevel(xp) - 1) + 2 * Math.max(0, Math.min(3, (pj && pj.hall) || 0));
/* renown: what each kind of shared activity earns in the daily tally, and its cap per member; chron is the share more
   the daily tally earns for each level of the Hall of Chronicles */
export const AL_XP = { active: 3, deal: 2, gift: 2, giftCap: 5, battle: 5, battleCap: 10, call: 5, callCap: 3, join: 10, donatePer: 10, donateDay: 50, chron: 0.1, rival: 4, rivalCap: 10, pactBreak: 100, study: 20 };
/* relations between alliances (rel {aid: …} on each): pacts both leaders sign, and rivalries one leader names. rival is
   the renown each battle against a rival's member earns in the daily tally (rivalCap a member), pactBreak what breaking
   a pact at once costs; a pact ends otherwise with AL_REL_NOTICE. At most AL_REL_MAX pacts (in force or offered) and
   rivals named by an alliance. */
export const AL_REL_MAX = { pact: 4, rival: 2 };
export const AL_REL_NOTICE = 3 * 86400000;
/* a pact in force: signed and not ended (a notice runs until end) */
export const alRelLive = (r, now) => !!r && r.k === 'pact' && (r.st === 'active' || (r.st === 'ending' && now < (Number(r.end) || 0)));
export const AL_ALLY_MIN = 65;

/* ── alliance roles (4 December 2026) ──
   Offices: each holder does one job (r on a member of mem). 's' the Second (the leader's deputy and heir, who acts for
   a leader away AL_SECOND_ACTS), 'p' the Purse (gives out the treasury), 'g' the Gate (invites, admits and removes
   members), 'w' the Works (builds projects and begins research projects), 'x' the type's own office (a defence pact's
   Herald of War, a trade bloc's Customs Master, a cultural union's Master of Revels, a research accord's Dean of
   Studies), 'd' the Diplomatic Officer (Diplomatic Relations, functions/diplomacy.js: requests to and from alliances of
   any region, the relationships, their channels, forums and joint communiques; a defence pact's Legate, a trade bloc's
   Consul, a cultural union's Emissary, a research accord's Attaché). 'o' is an officer from before, who keeps what
   officers could do (gate, works, studies, the channel) until the leader gives it an office. */
export const AL_OFFICES = ['s', 'p', 'g', 'w', 'x', 'd'];
/* how many may hold each office at alliance level 1, from level 4 and from level 7 (seats grow with the level) */
export const AL_OFFICE_SEATS = { s: [1, 1, 1], p: [1, 1, 2], g: [1, 2, 3], w: [1, 2, 2], x: [1, 1, 2], d: [1, 1, 1] };
export const alOfficeSeats = (k, xp) => { const s = AL_OFFICE_SEATS[k]; if (!s) return 0; const l = alLevel(xp); return s[l >= 7 ? 2 : l >= 4 ? 1 : 0]; };
/* what each duty needs: the offices that hold it (the leader holds every duty). gate: invitations, requests, removing
   plain members; works: projects and research projects; study: a research accord's joint studies (and research
   projects); purse: grants and supply requests; mod: deleting others' lines in the channel; pin: pinned orders; plan:
   a defence pact's war planner; tariff: a trade bloc's common tariff; revels: a cultural union's festival host; dip:
   diplomatic relations with other alliances (the Diplomatic Officer; the Second only while it acts for a leader away,
   which functions/diplomacy.js checks) */
export const AL_DUTY = {
  gate: ['s', 'g', 'o'], works: ['s', 'w', 'o'], study: ['s', 'x', 'o'], purse: ['s', 'p'], mod: ['s', 'g', 'x', 'o'],
  pin: ['s', 'x'], plan: ['s', 'x'], tariff: ['s', 'x'], revels: ['s', 'x'], dip: ['d']
};
/* the type office's own duty, and the research accord's Dean, who also begins research projects */
export const AL_TY_DUTY = { def: 'plan', trade: 'tariff', culture: 'revels', research: 'study' };
/* the Second acts for a leader who has not played for this long (the charter but its type, pacts and rivals) */
export const AL_SECOND_ACTS = 3 * 86400000;
/* an office's own name, which the leader may give (letters, spaces, apostrophes and hyphens) */
export const AL_OFFICE_NAME = 30;
/* service ranks, by days since joining: a recruit (no grants, no vote), a member, a veteran and an elder */
export const AL_RANKS = [['r', 0], ['m', 3], ['v', 30], ['e', 90]];
export const alRank = (t, now) => { const d = Math.max(0, (now - (Number(t) || 0)) / 86400000); let k = 'r'; for (const [r, at] of AL_RANKS) if (d >= at) k = r; return k; };
/* grants from the treasury, sent as a sealed Alliance Supply Cache (supply/{aid}_{id}):
   max     materials in one grant (twice as many for a War Chest and the Host's Purse)
   day     grants a member receives in a UTC day (twice as many from a War Chest)
   budget  the share of the treasury, in percent, given out in a UTC day unless the leader sets another (lo to hi)
   age     a member receives grants after this long in the alliance (a recruit does not)
   played  and only when its nation played this recently
   loan    a trade bloc's loan is owed back with this much more, within loanDays, from the member's next pledges
   scholar a research accord's scholarship costs the treasury this share of what it gives, once a member a week
   left    a member who leaves this soon after a grant is marked in the ledger and barred for bar
   keep    grants the ledger keeps */
export const AL_GRANT = { max: 600, day: 1, budget: 15, lo: 5, hi: 50, age: 3 * 86400000, played: 7 * 86400000, loan: 0.05, loanDays: 14,
  scholar: 0.8, scholarGap: 7 * 86400000, left: 7 * 86400000, bar: 30 * 86400000, keep: 80 };
/* the kinds of grant: a plain one, and each type's own (a defence pact's War Chest for a member at war, a trade bloc's
   loan, a cultural union's purse for its festival host, a research accord's scholarship) */
export const AL_GRANT_KINDS = { g: '', w: 'def', l: 'trade', h: 'culture', s: 'research' };
/* what a member may ask the Purse for: the reason, one of these */
export const AL_ASK_WHY = ['war', 'rebuild', 'project', 'start', 'other'];
/* a member away this long stands in the reserve: it takes no place and no vote until it plays again */
export const AL_RESERVE = 7 * 86400000;
/* pinned orders in the channel, at most */
export const AL_PINS = 3;
/* a defence pact's war planner: the march starts within planAhead and lasts 1 to planHours hours */
export const AL_PLAN = { ahead: 7 * 86400000, hours: 24, note: 200 };
/* member of the week: renown for the alliance when the leader names one */
export const AL_MOTW_XP = 15;
/* a merger of two alliances of a type: the kept one takes the larger renown and a quarter of the smaller; both sides
   vote for two days (AL_VOTE) once the other leader accepts */
export const AL_MERGE_SHARE = 0.25;
/* the gold vault (15 December 2026, gold sinks idea 13). Members give gold bars to their alliance's vault: a pledge of k
   'gold' on their own record (alp), whole bars, at most AL_GOLD.give in one pledge, credited by alDonate like any other.
   Bars in the vault never come out again: no grant, loan or purse reaches them. Each bar counts as AL_GOLD.unit
   materials towards the renown a gift earns. The works officers spend the vault on gildings (alGild), each level once:
   the banner (a gold edge and sheen wherever it flies) and the seat (its trim, then its roofs, then its walls). */
export const AL_GOLD = { give: 50, unit: 10 };
export const AL_GILD = { banner: { max: 1, cost: [25] }, hall: { max: 3, cost: [40, 80, 160] } };
