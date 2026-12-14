// Wiki Administrators (5 December 2026): a role an admin gives on a player's portal page (Inspect), for the players who
// look after the Edictum Wiki. Silver, a book for its icon, a title with no power in the game. A player may hold more
// than one role: every role's pill shows, in the chats, on the Community Board and on the nation card, and the name takes
// the colour of the highest, in this order: admin, moderator, wiki administrator, ambassador.
// The appointment itself is checked on the emulators in test/admin.test.mjs and in a browser in test/wiki-admin-e2e.mjs.
// Run with: node --test test/wiki-admin.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const game=gameSource(),admin=read('../functions/admin.js'),accounts=read('../functions/accounts.js'),rules=read('../firestore.rules');
const upto=(start,end)=>{const a=game.indexOf(start);assert(a>0,`the game still has ${start}`);const b=game.indexOf(end,a);assert(b>a,`${end} still follows ${start}`);return game.slice(a,b);};

/* the game's role functions, with who holds what as plain sets */
function roles({admins=[],mods=[],wikis=[],ambs=[]}={}){
  const ctx={S:{wikis:new Set(wikis)},STAFF_PILL:'S',MOD_PILL:'M',WIKI_PILL:'W',AMB_PILL:'A',
    isStaff:id=>admins.includes(id)||mods.includes(id),isModId:id=>mods.includes(id),isAmbId:id=>ambs.includes(id)};
  vm.runInNewContext(upto('function isWikiId(id){','/* A bare Assembly seat'),ctx);
  return ctx;
}

test('the name takes the colour of the highest role: admin, moderator, wiki administrator, ambassador',()=>{
  const g=roles({admins:['adm'],mods:['mod'],wikis:['adm','mod','wk','both'],ambs:['amb','both']});
  assert.equal(g.roleOf('wk'),'wiki');
  assert.equal(g.roleOf('both'),'wiki','a wiki administrator who is an ambassador too: silver');
  assert.equal(g.roleOf('mod'),'mod','a moderator who is a wiki administrator too: green');
  assert.equal(g.roleOf('adm'),'st','an admin who is a wiki administrator too: the staff colour');
  assert.equal(g.roleOf('amb'),'amb');
  assert.equal(g.roleOf('nobody'),'');
  assert.equal(g.roleOf('nobody','mod'),'mod','a line stamped by the server as a moderator’s stays one');
  assert.equal(g.roleOf('nobody','admin'),'st');
  assert.equal(roles({wikis:['x'],ambs:['x'],admins:['x']}).roleOf('x'),'st','every role at once: admin first');
});

test('every role the player holds shows, highest first',()=>{
  const g=roles({admins:['adm'],mods:['mod'],wikis:['adm','mod','wk','both'],ambs:['amb','both']});
  assert.deepEqual(Array.from(g.rolePills('both')),['W','A']);
  assert.deepEqual(Array.from(g.rolePills('mod')),['M','W']);
  assert.deepEqual(Array.from(g.rolePills('adm')),['S','W']);
  assert.deepEqual(Array.from(g.rolePills('wk')),['W']);
  assert.deepEqual(Array.from(g.rolePills('amb')),['A']);
  assert.deepEqual(Array.from(g.rolePills('nobody')),[]);
  assert.equal(g.rolePillOf('both'),'WA','the nation card and the chat’s nation card show them all');
});

test('the chats and the Community Board use the same order and show every pill',()=>{
  assert.ok(game.includes("const rl=m.tm?'':roleOf(m.a,m.st);"),'a chat line: the highest role colours the name');
  assert.ok(game.includes("rps=m.tm?[]:rolePills(m.a,m.st),rp=rps.map(rgcRoleIc).join('')"),'and every role’s badge leads its marks');
  assert.ok(game.includes("rps.join('')+chatDelegateMark(m.a)+marks"),'and the chat’s nation card spells out every role');
  assert.ok(game.includes('class="cb-au-n cbt-nmb${rl?\' rl-\'+rl:\'\'}" data-act="cbt-card"'),'a Board post: the name in the highest role’s colour (a button that opens the name card)');
  assert.ok(game.includes("${rolePills(p.a,p.st).join('')}"),'and every role’s pill, the ambassador’s and the wiki administrator’s included');
  assert.match(game,/\.rgc-nm\.rl-wiki,\.cb-au-n\.rl-wiki\{color:color-mix\(in srgb,#8b939b 65%,var\(--ink\)\)\}/,'silver names');
  assert.match(game,/\.staff-pill\.wiki\{background:linear-gradient\(180deg,#e4e8ec,#b6bdc5\);color:#20262c;/,'a silver pill with dark letters');
  const pill=game.slice(game.indexOf("const WIKI_PILL='"),game.indexOf("const MOD_PILL='"));
  assert.match(pill,/Wiki Administrator<\/span>';/);
  assert.ok(!pill.includes('<circle'),'its own icon, a book, not the ambassador’s globe');
});

test('every player reads the list; only the server writes it, an admin decides, and it goes with a deleted account',()=>{
  assert.ok(game.includes("listen(db.collection('wikiAdmins').as('staff.wiki'),qs=>{"),'the game reads the list');
  assert.ok(game.includes("sw('admin-wikirole',wiki,'Appoint as wiki administrator','Stand down as wiki administrator',ADMX.wikiRoleBusy)"),'Inspect has its switch, in the Roles row');
  assert.ok(game.includes("if(a==='admin-wikirole'){adminWikiRoleSet(id,el.dataset.v==='on');return;}"));
  assert.ok(game.includes("await adminRequest({op:'setWiki',uid,on})"));
  assert.match(rules,/match \/wikiAdmins\/\{uid\} \{\n\s+allow read: if true;\n\s+\}/,'read by all, written by nobody but the server');
  const fn=admin.slice(admin.indexOf('async function setWiki('),admin.indexOf('/* The ambassadors\' notes'));
  assert.ok(fn.includes("db.doc('wikiAdmins/' + uid).set({ t: Date.now() })"));
  assert.ok(!fn.includes('setCustomUserClaims'),'a title, not a power: no claim');
  assert.ok(!fn.includes('failed-precondition'),'it goes with any other role');
  assert.ok(fn.includes("action: on ? 'wiki_appointed' : 'wiki_removed'"),'the audit keeps it');
  /* after the moderators' early return, so only an admin reaches it */
  assert.ok(admin.indexOf("if (d.op === 'setWiki') return setWiki(db, actor, d);")>admin.indexOf("throw new HttpsError('permission-denied', 'Only Edictum admins can use the console.');"));
  assert.ok(accounts.includes("'ambassadors/', 'wikiAdmins/',"),'a deleted account loses the title');
});
