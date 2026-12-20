// The Chancery Club's comfort extras (the comfort list of 20 December 2026: 5, 6 and 12): the letter desk (labels of
// your own, pinned letters), letter templates and your layout (the Overview in your own order, a compact layout). The
// pure parts run in a sandbox; the rest is read from the source.
//   node --test test/club-comfort.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { PERKS } from '../functions/shop-core.js';
import { gameSource } from '../game/source.mjs';

const src = gameSource(), read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const part = read('game/parts/js/2026-12-20-club-comfort.js'), css = read('game/parts/css/2026-12-20-club-comfort.css');
const msgs = read('game/parts/js/0090-growth-milestones.js'), tabs = read('game/parts/js/0450-nation-page-in-tabs.js');

/* a function of the game as written: one line, or up to its closing brace at the start of a line */
function fn(name) {
  const i = src.indexOf('\nfunction ' + name + '(');
  assert.ok(i >= 0, name + ' is in the game');
  const line = src.slice(i + 1, src.indexOf('\n', i + 1)), open = (line.match(/\{/g) || []).length, shut = (line.match(/\}/g) || []).length;
  return open === shut ? line : src.slice(i + 1, src.indexOf('\n}\n', i) + 2);
}
const constLine = name => { const i = src.indexOf('\nconst ' + name + '='); assert.ok(i >= 0, name); return src.slice(i + 1, src.indexOf('\n', i + 1)); };

function sandbox(nation = {}) {
  const ctx = { S: { nation }, Math, Number, String, Array, Object, Set, Map, JSON, nameOf: id => ({ them: 'Valoria', grp: 'Friends' })[id] || id, dmIsGroup: id => id === 'grp' };
  vm.createContext(ctx);
  vm.runInContext([constLine('DM_LABELS'), 'var DM_MAX=2500;', 'function dmUid(x){return typeof x==="string"&&x.length>2;}', fn('dmx'), fn('dmxClean'),
    part.slice(part.indexOf('const CCD_LB_MAX'), part.indexOf('const CCD={')).replace(/^const /gm, 'var '),
    fn('ccdDmxKeep'), 'var ccdLabels=' + part.match(/const ccdLabels=(.*);\n/)[1] + ';', fn('dmAllLabels'), fn('dmLbOk'), fn('dmLbCls'),
    'var ccdTplFill=' + part.match(/const ccdTplFill=(.*);\n/)[1] + ';', fn('ccdTplKey'),
    part.slice(part.indexOf('const NVO_KEYS'), part.indexOf('NORM_HOOKS.push')).replace(/^const /gm, 'var '), fn('nvoOrder'), fn('nvArrange')].join('\n'), ctx);
  return ctx;
}

test('5: the record keeps labels of your own, pinned letters and templates, within their limits', () => {
  const c = sandbox(), J = v => JSON.parse(JSON.stringify(v));
  const x = J(c.dmxClean({
    cl: [['1', '  Grain deals  ', 3], ['1', 'Twice', 0], ['9', 'Bad key', 0], ['2', '', 1], ['3', 'A name far longer than twenty letters', 42], 'junk'],
    lb: { them: 'tw13x', other: '9' },
    pl: { them: Array.from({ length: 14 }, (_, i) => 1000 + i).concat(1000, -5, 1.5), none: [] },
    tp: [['Greeting', 'Hello {THEM}', 'Dear {THEM}, from {ME}.'], ['', 'no name', 'text'], ['Empty', '', '   ']]
  }));
  assert.deepEqual(x.cl, [['1', 'Grain deals', 3], ['3', 'A name far longer th', 7]], 'keys 1 to 8 once each, names trimmed to 20, colours 0 to 7');
  assert.equal(x.lb.them, 'tw13', 'a conversation keeps the five and the own labels that exist');
  assert.equal(x.lb.other, undefined);
  assert.deepEqual(x.pl.them, [1004, 1005, 1006, 1007, 1008, 1009, 1010, 1011, 1012, 1013], 'ten letters a conversation, the latest pinned');
  assert.equal(x.pl.none, undefined);
  assert.deepEqual(x.tp, [['Greeting', 'Hello {THEM}', 'Dear {THEM}, from {ME}.']], 'a template needs a name and a letter');
  /* forty pinned letters in all */
  const many = Object.fromEntries(Array.from({ length: 6 }, (_, p) => ['peer' + p, Array.from({ length: 10 }, (_, i) => 1 + i)]));
  const y = c.dmxClean({ pl: many });
  assert.equal(Object.values(y.pl).flat().length, 40);
  /* twelve templates, the text as long as a letter */
  const z = c.dmxClean({ tp: Array.from({ length: 15 }, (_, i) => ['T' + i, '', 'x'.repeat(3000)]) });
  assert.equal(z.tp.length, 12); assert.equal(z.tp[0][2].length, 2500);
  assert.equal(c.dmxClean({}), null, 'nothing to keep');
});

test('5: own labels sit beside the five, with their own colours', () => {
  const c = sandbox({ dmx: { cl: [['1', 'Grain', 5]] } });
  assert.equal(c.dmAllLabels().map(l => l[0]).join(''), 'twafi1');
  assert.ok(c.dmLbOk('1') && c.dmLbOk('t') && !c.dmLbOk('2') && !c.dmLbOk('') && !c.dmLbOk(undefined));
  assert.equal(c.dmLbCls('1'), 'dm-lc dm-lc-5'); assert.equal(c.dmLbCls('w'), 'dm-lb-w');
  for (let i = 0; i < 8; i++) assert.ok(css.includes('.dm-lc-' + i + '{--lbc:'), 'colour ' + i);
  /* the Messages page uses them everywhere the five are */
  assert.ok(msgs.includes("const dmLabelName=k=>(dmAllLabels().find(l=>l[0]===k)||[k,k])[1];"));
  assert.ok(msgs.includes("LF=dmLbOk(S.dmL)?S.dmL:''") && msgs.includes("if(!dmLbOk(k))return;"), 'the filter and the menu take them');
  assert.equal((msgs.match(/dmAllLabels\(\)\.map\(\(\[k,l\]\)=>/g) || []).length, 2, 'in the conversation menu and the filter chips');
  assert.ok(!/dm-lb-\$\{k\}/.test(msgs), 'every label mark takes its class from dmLbCls');
  assert.ok(msgs.includes('${ccdLbTools(th)}</div>${ccdLbPanel()}'), 'pinned letters and the label editor beside the chips');
  assert.ok(part.includes("x.lb[p]=String(x.lb[p]).replace(k,'')"), 'a removed label leaves every conversation');
});

test('5: pinned letters: a tool on each letter, a strip in the conversation, a filter, gone with the conversation', () => {
  assert.ok(msgs.includes('">Report</button>`:\'\'}${ccdPinTool(peer,m)}</span>`;'), 'beside Reply and Report');
  assert.ok(msgs.includes('${ccdPinned(peer,m)?\' ccd-pinned\':\'\'}"${lpGlyph(P.lp)} data-t="${m.t}">'), 'a pinned letter is marked, and each letter can be found by its time');
  assert.ok(msgs.includes("''}${ccdPinStrip(peer,all)}<ol class=\"bubs\""), 'above the letters');
  assert.ok(msgs.includes('if(S.dmP&&!ccdPins(id).length)return false;') && msgs.includes("S.dmL='';S.dmA='';S.dmP=false;"), 'the filter, cleared with the others');
  assert.ok(msgs.includes('if(x.lb)delete x.lb[peer];if(x.pl)delete x.pl[peer];'), 'deleting a conversation unpins its letters');
  assert.ok(fn('ccdPinTool').includes("if(!on&&!shopMember())return '';"), 'pinning is the Club’s; unpinning is anyone’s');
  assert.ok(fn('ccdPin').includes('CCD_PIN_PEER') && fn('ccdPin').includes('CCD_PIN_ALL'));
});

test('6: templates: the names become {THEM} and {ME}, and come back as the names of the next letter', () => {
  const c = sandbox({ name: 'Eternia' });
  assert.equal(c.ccdTplKey('Dear Valoria, Eternia sends greetings to all of Valoria.', 'them'), 'Dear {THEM}, {ME} sends greetings to all of {THEM}.');
  assert.equal(c.ccdTplKey('Dear friends of Eternia', 'grp'), 'Dear friends of {ME}', 'a group’s name stays as written');
  assert.equal(c.ccdTplFill('Dear {THEM}, from {ME}. {THEM}!', 'them'), 'Dear Valoria, from Eternia. Valoria!');
  const c2 = sandbox({ name: 'Greater Valoria' });
  assert.equal(c2.ccdTplKey('Greater Valoria writes to Valoria', 'them'), '{ME} writes to {THEM}', 'the longer name first, so neither is cut out of the other');
  assert.ok(msgs.includes('${ccdTplBtn(peer)}${!grp&&px&&!px.npc&&!px.far?'), 'in the letter’s tools');
  assert.ok(!fn('ccdTplPanel').includes('<form'), 'no form inside the letter’s form: its button would send the letter');
  assert.ok(part.includes("e.key==='Enter'&&e.target&&e.target.id==='ccd-tp-name'"), 'Enter in its name saves the template, never sends the letter');
  assert.ok(fn('ccdTplSave').includes("if(!shopMember()){toast('Saving templates is part of the Chancery Club.');return;}"));
  assert.ok(!fn('ccdTplUse').includes('shopMember'), 'a template made stays usable after a membership ends');
});

test('12: the Overview in your own order: named blocks, hidden ones left out, the rest where they were', () => {
  const c = sandbox();
  const B = [['notes', 'N'], ['steps', 'S'], ['hero', 'H'], ['freedoms', 'F'], ['grid', 'G'], ['territory', 'T'], ['print', 'P'], ['', 'u'], ['news', 'D'], ['fading', 'B'], ['coming', 'C'], ['club', 'K']];
  assert.equal(c.nvArrange(B, {}), 'NSHFGTPuDBCK', 'as it always was without an order of its own');
  assert.equal(c.nvArrange(B, { nvo: { o: ['club', 'news', 'hero'] } }), 'NSKDHFGuTPBC', 'the order chosen first, the notices and What’s next still first, an unnamed section in its place');
  assert.equal(c.nvArrange(B, { nvo: { x: ['print', 'fading'] } }), 'NSHFGTuDCK', 'hidden');
  assert.deepEqual(JSON.parse(JSON.stringify(c.nvoClean({ o: ['news', 'nope', 'news', 'hero'], x: ['bad'] }))), { o: ['news', 'hero'] });
  assert.equal(c.nvoClean({ o: [], x: [] }), null); assert.equal(c.nvoClean([1]), null);
  assert.equal(c.nvoClean({ x: ['hero', 'territory'] }), null, 'the nation’s card and the territory are moved, never hidden: the way onto the map is there');
  assert.equal(c.NVO_KEYS.join(), 'hero,freedoms,grid,territory,print,news,fading,coming,club', 'the Overview’s own order');
  for (const k of c.NVO_KEYS) assert.ok(c.NVO_LBL[k], k + ' has a name in Settings');
  /* the hooks say their names; the Overview is drawn through nvArrange */
  assert.ok(tabs.includes('function nvTag(t,f,k){f.nvt=t;if(k)f.nvk=k;return f;}'));
  assert.ok(tabs.includes("B.push([f.nvk||'',runHooks([f],x,now).join('')]);") && tabs.includes('return nvArrange(B,n);'));
  for (const [f, k] of [['0180-motion.js', 'print'], ['0240-press-office.js', 'news'], ['0320-fleeting-finds.js', 'fading'], ['2026-12-14-almanac.js', 'coming'], ['2026-12-20-club-round-four.js', 'club']])
    assert.ok(new RegExp(`,'${k}'\\)\\);`).test(read('game/parts/js/' + f)), f + ' names its section ' + k);
  assert.ok(part.includes('NORM_HOOKS.push((n,d)=>{const v=nvoClean(d&&d.nvo);if(v)n.nvo=v;});'), 'kept with the nation');
  assert.ok(read('game/parts/js/0480-settings.js').includes("${OBS?'':ccdLayoutCard(n)}"), 'in Settings › Display');
  assert.ok(fn('ccdNvo').includes("if(!shopMember()){toast('Arranging the Overview is part of the Chancery Club.');return;}"));
  assert.ok(part.includes("else if(a==='ccd-nvo-reset'){if(S.nation&&S.nation.nvo)sgApply(n=>{delete n.nvo;});"), 'back to the usual Overview without the Club');
});

test('12: a compact layout on this device, set from the first page drawn', () => {
  assert.ok(part.includes('shell=(f=>function(){ccdCompactApply();return f.apply(this,arguments);})(shell);'), 'a wrapper of shell, which stays in the game');
  assert.ok(!/\nrender=\(/.test(part), 'never a wrapper of render, which is the pass’s');
  assert.ok(fn('ccdCompactOn').includes("localStorage.getItem('edictum.compact')==='1'"));
  assert.ok(fn('ccdCompactSet').includes("if(on&&!shopMember())"), 'turned on by members; off by anyone');
  for (const s of ['html.ccd-compact .main{', 'html.ccd-compact .section{', 'html.ccd-compact .bub{']) assert.ok(css.includes(s), s);
});

test('17 and the Club card: the extras are counted and described, and touch nothing that counts', () => {
  for (const k of ['letters', 'layout']) {
    assert.ok(PERKS.includes(k), k + ' is a perk the server knows'); assert.ok(part.includes(`cr4Perk('${k}')`), k + ' is told by the page');
    assert.ok(new RegExp(`${k}:'`).test(read('game/lazy/shopstats.js')), k + ' has a name on the admin Shop page');
  }
  assert.ok(read('game/parts/js/0660-cartographer-pack.js').includes("['Your letter desk','Pins and five labels on conversations','Also your own labels, pinned letters and 12 templates']"));
  assert.ok(read('game/parts/js/0670-one-month-at-the-chancery.js').includes('<li><b>Your layout:</b>'));
  /* comfort only: nothing here reads or writes what the economy, the queue, timers or units use */
  for (const w of ['.res', 'bq', 'gold', 'econ', 'timer', 'units', 'queue']) assert.ok(!part.includes(w), 'never ' + w);
});
