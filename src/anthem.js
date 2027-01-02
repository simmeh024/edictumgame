/* Edictum · the Anthem Studio's composer and orchestra (src/anthem.js, served as /assets/anthem.<hash>.js and fetched only
 * when a player opens the Anthem Studio or presses play on an anthem).
 *
 * compose(cfg) turns a saved anthem (seed, style, mood, key, scale, tempo, duration, instruments, composer version) into
 * an arrangement: intro, phrases, cadences and a held last chord, every note of every instrument. The same cfg and
 * version always give the same notes on every browser: all chance comes from generators seeded by the seed and by what
 * the choice is for, all timing is in ticks (12 a beat), and no clock or Math.random is read. The composer of
 * each version stays here under its number (COMPOSERS), so a nation's adopted anthem keeps its notes when a later
 * version learns new tricks.
 *
 * play(arr, opts) performs an arrangement on a Web Audio context the page created after a click, with instruments
 * synthesised on the spot: no samples, nothing downloaded, no service paid. Brass, strings, military drums, piano,
 * organ, flute, harp (plucked strings computed once a pitch), a wordless choir (voices through formant filters), an
 * overdriven electric guitar, a bass guitar, a drum kit and a synth lead, and for the Chancery Club timpani, horns, bells,
 * glockenspiel, a synth pad, an electric piano (two sines, one bending the other), bagpipes and an accordion. One anthem
 * plays at a time; stop() frees everything.
 *
 * Rock, K-pop and Cyberpunk (December 2026) came after the first anthems were adopted. They have chords of their own
 * (XPROG, heard only in them), and the newer instruments stand in the older styles' lists only where no older anthem
 * reaches, so every anthem composed before them keeps every note (the fingerprints in test/anthem.test.mjs).
 *
 * Baroque, Sea shanty, Lullaby, Opera, Big band and Tango (6 December 2026) are the Conservatory's: a nation opens the
 * first by building one, and one more with each of its five upgrades (game/edictum.html, "the Conservatory"). Each has
 * chords of its own (YPROG, by style), rhythms, drums and a kit groove of its own, and is added to the style table after
 * the older styles were given the newer instruments, so nothing an older style or an older anthem reads has moved.
 *
 * The third edition (7 December 2026) is recipe version 2: eight more styles (Mariachi to Space ambient, YPROG like the
 * Conservatory's), thirteen instruments (trumpet to an 8-bit chip, taiko and handclaps among them), five atmospheres,
 * three time signatures over any style (ts), 75 and 90 seconds, the order of the parts (fm), who plays in which part
 * (sx) and a mix (mx: each instrument's level and place left to right). A recipe needs version 2 when it uses any of them
 * (need): version 1 never could, and a page from before keeps a version-2 anthem as it came instead of reading it wrongly.
 * Both versions are composed by compose1, which writes every recipe of version 1 exactly as before: each new thing is
 * reached only by a recipe that holds it (test/anthem.test.mjs pins the fingerprints, and 9,600 older recipes composed
 * identically before and after).
 *
 * Music hall (14 December 2026), opened in the game by finishing the citizens' story Letters from Willow Street, is a
 * style of version 2 added after all of them, so no index moves. It brings four secondary dominants (I7, VI7, III7, VV7
 * in CH), a woodblock for the drum kit (DRUM_K.W), an oom-pah whose bass falls on both strong beats (ST[..].ob) and a
 * refrain the band sings along to (ST[..].sing): each is reached only by a recipe in Music hall, so no other anthem moves.
 *
 * Skald's Hall (23 December 2026), the Saga Pack's in the Shop, is of version 2 as well and added after Music hall: a lyre
 * (the harp) tells the tune over a drone of low voices and a slow skin drum, in open fifths and the old modes. It needs
 * nothing new of the composer but its own rows in the tables, so no other anthem moves.
 *
 * Roller Rink (24 December 2026), the Retro Pack's in the Shop, comes after it in the same way: a kick on every beat, open
 * hats between them, a bass in octaves, high strings, claps on two and four and a guitar's quick chords.
 *
 * Danse Macabre (25 December 2026), the Medieval Pack's in the Shop, comes last: a quick dance in three for a fiddle, with
 * chords that hold the tritone, dry bones (the woodblock), a hand drum and a church bell that tolls the keynote.
 *
 * Summer Festival (28 December 2026), the Floating World Pack's in the Shop, comes after it: a dance in four for a bamboo flute and
 * a plucked lute, its tune on the five notes that leave out the fourth and the seventh, with great drums and a hand bell.
 *
 * Table Music (29 December 2026), the State Banquet Pack's in the Shop, comes after it: a quick waltz played on what is on the
 * table. The tune is rung on glasses filled to pitch, over a copper pot, a lobster's castanets and the dinner gong.
 *
 * Midnight Galop (9 January 2027), the Once Upon a Nation Pack's in the Shop, comes last: a musical box has the tune, the chords
 * are plucked between the beats over a pair of hooves, and the clock in the tower strikes twelve, the last stroke on the last chord.
 */
(function(root){
'use strict';
const VERSION=2,TPB=12;

/* ── what a player can choose ── */
const STYLES=['orchestral','march','royal','medieval','folk','revolutionary','classical','modern','chorale','fanfare','waltz','rock','kpop','cyberpunk',
  'baroque','shanty','lullaby','opera','bigband','tango','mariachi','samba','reggae','reel','gospel','chiptune','epic','space','musichall','skald','rink','macabre','matsuri','tablemusic','galop'];
const CLUB_STYLES=['chorale','fanfare','waltz'];
const MOODS=['triumphant','peaceful','solemn','patriotic','imperial','melancholic','heroic','mysterious','energetic','dark','playful','hopeful','nostalgic','defiant','romantic'];
const INSTS=['brass','strings','drums','piano','organ','flute','harp','choir','timpani','horns','bells','glock','guitar','bassgtr','kit','synth','synpad','epiano','pipes','accord',
  'trumpet','sax','harpsi','marimba','steeldr','banjo','mandolin','sitar','koto','panflute','taiko','claps','chip'];
const CLUB_INSTS=['timpani','horns','bells','glock','synpad','epiano','pipes','accord'];
const PERC=['drums','timpani','kit','taiko','claps'];
const DURS=[15,30,45,60,75,90],CLUB_DURS=[60,75,90];
/* the third edition: what only a recipe of version 2 can hold */
const V2_STY=STYLES.slice(20),V2_MOOD=MOODS.slice(10),V2_INS=INSTS.slice(20),V2_DURS=[75,90];
/* time signatures over any style (ts); the parts a form is made of (fm: Theme, Refrain, Bridge, Reprise) and the parts
   an instrument can sit out (sx, intro and coda too); a mix: each instrument's level (0 to 150, per cent) and place
   (-100 left to 100 right) */
const METRES=['6/8','5/4','7/8'],FM_KEYS=['A','C','B','R'],FM_MAX=24,SX_KEYS=['intro','A','C','B','R','coda'],MX_LV=150;
/* notes of the melody a player moved: at most MV_MAX, each up to MV_STEP scale steps, at ticks up to MV_T */
const MV_MAX=400,MV_STEP=7,MV_T=6000;
const NAMES={orchestral:'Orchestral',march:'Military march',royal:'Royal ceremonial',medieval:'Medieval',folk:'Traditional folk',
  revolutionary:'Revolutionary',classical:'Classical',modern:'Modern ceremonial',chorale:'Cathedral chorale',fanfare:'Grand fanfare',waltz:'Court waltz',
  rock:'Rock anthem',kpop:'K-pop',cyberpunk:'Cyberpunk',
  baroque:'Baroque',shanty:'Sea shanty',lullaby:'Lullaby',opera:'Opera',bigband:'Big band',tango:'Tango',
  mariachi:'Mariachi',samba:'Samba',reggae:'Reggae',reel:'Celtic reel',gospel:'Gospel',chiptune:'Chiptune',epic:'Film epic',space:'Space ambient',musichall:'Music hall',skald:'Skald’s Hall',rink:'Roller Rink',macabre:'Danse Macabre',matsuri:'Summer Festival',tablemusic:'Table Music',galop:'Midnight Galop',
  triumphant:'Triumphant',peaceful:'Peaceful',solemn:'Solemn',patriotic:'Patriotic',imperial:'Imperial',melancholic:'Melancholic',heroic:'Heroic',mysterious:'Mysterious',
  energetic:'Energetic',dark:'Dark',playful:'Playful',hopeful:'Hopeful',nostalgic:'Nostalgic',defiant:'Defiant',romantic:'Romantic',
  brass:'Brass',strings:'Strings',drums:'Military drums',piano:'Piano',organ:'Organ',flute:'Flute',harp:'Harp',choir:'Wordless choir',timpani:'Timpani',horns:'French horns',bells:'Carillon bells',glock:'Glockenspiel',
  guitar:'Electric guitar',bassgtr:'Bass guitar',kit:'Drum kit',synth:'Synth lead',synpad:'Synth pad',epiano:'Electric piano',pipes:'Bagpipes',accord:'Accordion',
  trumpet:'Trumpet',sax:'Saxophone',harpsi:'Harpsichord',marimba:'Marimba',steeldr:'Steel drum',banjo:'Banjo',mandolin:'Mandolin',sitar:'Sitar',koto:'Koto',
  panflute:'Pan flute',taiko:'Taiko drums',claps:'Handclaps',chip:'8-bit chip'};

/* the melody's moved notes, [tick, scale steps]: in time order, each tick once, none that is not a move */
function moves(v){if(!Array.isArray(v))return [];const m=new Map();
  for(const x of v){if(!Array.isArray(x)||x.length!==2)continue;const t=x[0],d=x[1];
    if(!Number.isInteger(t)||t<0||t>MV_T||!Number.isInteger(d)||d===0||d<-MV_STEP||d>MV_STEP)continue;m.set(t,d);}
  return [...m.entries()].sort((a,b)=>a[0]-b[0]).slice(0,MV_MAX);}
/* the order of the parts: Theme, Refrain, Bridge and Reprise, as many as FM_MAX; none: the composer's own */
const form=v=>Array.isArray(v)?v.filter(x=>FM_KEYS.includes(x)).slice(0,FM_MAX):[];
/* the parts each instrument sits out, {part: [instruments]}: only instruments that play, in the list's order */
function sits(v,ins){if(!v||typeof v!=='object'||Array.isArray(v))return null;const o={};
  for(const k of SX_KEYS){const L=Array.isArray(v[k])?ins.filter(i=>v[k].includes(i)):[];if(L.length)o[k]=L;}
  return Object.keys(o).length?o:null;}
/* the mix, {instrument: [level, place]}: only instruments that play, whole numbers in range */
function mixOf(v,ins){if(!v||typeof v!=='object'||Array.isArray(v))return null;const o={};
  for(const i of ins){const x=v[i];if(!Array.isArray(x)||x.length!==2)continue;const lv=x[0],pn=x[1];
    if(Number.isInteger(lv)&&lv>=0&&lv<=MX_LV&&Number.isInteger(pn)&&pn>=-100&&pn<=100)o[i]=[lv,pn];}
  return Object.keys(o).length?o:null;}
/* the composer version a recipe needs: 2 once it holds anything of the third edition */
function need(c){
  if(!c)return 1;
  return V2_STY.includes(c.st)||V2_MOOD.includes(c.mo)||V2_DURS.includes(+c.du)||(Array.isArray(c.ins)&&c.ins.some(i=>V2_INS.includes(i)))||
    METRES.includes(c.ts)||(Array.isArray(c.fm)&&c.fm.length>0)||!!(c.sx&&typeof c.sx==='object'&&Object.keys(c.sx).length)||!!(c.mx&&typeof c.mx==='object'&&Object.keys(c.mx).length)?2:1;
}
/* a saved anthem's musical part, cleaned: null when it cannot be played */
function norm(c){
  if(!c||typeof c!=='object')return null;
  const s=Math.floor(+c.s),k=Math.floor(+c.k),bpm=Math.round(+c.bpm),du=+c.du,v=Math.floor(+c.v);
  const ins=Array.isArray(c.ins)?INSTS.filter(i=>c.ins.includes(i)):[];
  if(!(s>0&&s<2147483648)||!(k>=0&&k<12)||!(bpm>=60&&bpm<=160)||!DURS.includes(du)||!STYLES.includes(c.st)||!MOODS.includes(c.mo))return null;
  if(c.sc!=='major'&&c.sc!=='minor')return null;if(!ins.some(i=>!PERC.includes(i)))return null;
  const o={s,v:v>=1&&v<=VERSION?v:VERSION,st:c.st,mo:c.mo,k,sc:c.sc,bpm,du,ins},mv=moves(c.mv);if(mv.length)o.mv=mv;
  if(METRES.includes(c.ts))o.ts=c.ts;
  const fm=form(c.fm);if(fm.length)o.fm=fm;
  const sx=sits(c.sx,ins);if(sx)o.sx=sx;
  const mx=mixOf(c.mx,ins);if(mx)o.mx=mx;
  return o;
}

/* ── chance: every choice comes from a generator seeded by the anthem's seed and what the choice is for ── */
function h32(str){let h=0x811c9dc5;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,0x01000193);}
  h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);h^=h>>>16;return h>>>0;}
function rng(seed,tag){let a=h32(String(seed)+'|'+tag);return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
function wpick(R,items,wf){let tot=0;const w=items.map(x=>{const v=Math.max(0,+wf(x)||0);tot+=v;return v;});if(!(tot>0))return items[0];
  let u=R()*tot;for(let i=0;i<items.length;i++){u-=w[i];if(u<0)return items[i];}return items[items.length-1];}
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
/* exp and sin from + − × ÷ alone. Those are rounded alike on every machine; Math.exp and Math.sin are not (each browser
   brings its own), and a choice that hangs on a last digit must come out the same in every browser */
function pexp(x){if(!(x>-40))return 0;let k=0;while(x<-.5){x/=2;k++;}let s=1,t=1;for(let i=1;i<14;i++){t*=x/i;s+=t;}while(k-->0)s*=s;return s;}
function psin(x){const P2=2*Math.PI;x-=Math.floor(x/P2)*P2;if(x>Math.PI)x-=P2;const q=x*x;let t=x,s=x;for(let i=1;i<10;i++){t*=-q/((2*i)*(2*i+1));s+=t;}return s;}
const mod=(a,n)=>((a%n)+n)%n;
const r2=v=>Math.round(v*100)/100;

/* ── harmony ── */
const SCALE={major:[0,2,4,5,7,9,11],minor:[0,2,3,5,7,8,10]};
/* chords by scale degree (0 the tonic): t its tones as steps above the root, b the bass's step (an inversion), M and m
   the notes it alters in a major and in a minor key ({degree: semitones}) */
const CH={
  I:{r:0},ii:{r:1},iii:{r:2},IV:{r:3},V:{r:4,m:{6:1}},vi:{r:5},vii:{r:6,m:{6:1}},
  V7:{r:4,t:[0,2,4,6],m:{6:1}},ii7:{r:1,t:[0,2,4,6]},I6:{r:0,b:2},I64:{r:0,b:4},IV6:{r:3,b:2},V6:{r:4,b:2,m:{6:1}},
  VV:{r:1,M:{3:1},m:{3:1,5:1}},bVII:{r:6,M:{6:-1}},bVI:{r:5,M:{5:-1,2:-1}},iv:{r:3,M:{5:-1}},IVd:{r:3,m:{5:1}},v:{r:4,M:{6:-1}},
  Isus:{r:0,t:[0,3,4]},Vsus:{r:4,t:[0,3,4],m:{6:1}},I5:{r:0,t:[0,4]},V5:{r:4,t:[0,4]},
  /* Music hall's secondary dominants, with their sevenths, in a major and a minor key alike: I7 leads to IV, VV7 to V,
     VI7 to ii, III7 to vi (bVI in a minor key) */
  I7:{r:0,t:[0,2,4,6],M:{6:-1},m:{2:1}},VV7:{r:1,t:[0,2,4,6],M:{3:1},m:{3:1,5:1}},VI7:{r:5,t:[0,2,4,6],M:{0:1},m:{5:1,0:1,2:1}},III7:{r:2,t:[0,2,4,6],M:{4:1},m:{1:-1}}
};
const pcOf=(d,sc,alt)=>12*Math.floor(d/7)+SCALE[sc][mod(d,7)]+((alt&&alt[mod(d,7)])||0);
function chord(sym,sc){
  const c=CH[sym]||CH.I,alt=(sc==='minor'?c.m:c.M)||{},t=c.t||[0,2,4],tones=t.map(x=>c.r+x);
  return {sym,r:c.r,tones,g:new Set(tones.map(d=>mod(d,7))),alt,b:c.r+(c.b||0),pcs:tones.map(d=>mod(pcOf(d,sc,alt),12)),bpc:mod(pcOf(c.r+(c.b||0),sc,alt),12)};
}

/* progressions, four bars each (two chords in a bar are joined by a dot), tagged by what they suit */
const PROG={
  A:[['I IV I V',3,'basic folk march'],['I vi ii V',3,'classic orch'],['I IV ii V',2,'classic royal'],['I I IV V',2,'basic folk'],
     ['I V vi V',1.5,'modern'],['I iii IV V',1.5,'modern melancholic'],['I bVII IV V',1.5,'heroic modal'],['I vi IV V',2,'modern'],
     ['I VV V V',1,'classic royal'],['I IV VV V',1.5,'royal orch'],['I V I V',2,'march folk basic'],['I bVII I V',1.5,'medieval modal'],
     ['I vi iv V',1,'melancholic solemn'],['I bVI bVII V',1,'mysterious heroic'],['I IV.I ii.vi V',1,'chorale royal']],
  C:[['I IV V I',3,'basic folk march'],['I vi ii.V I',3,'classic orch'],['I IV I64.V7 I',2.5,'classic royal orch'],['I IV ii.V7 I',2,'classic chorale'],
     ['I V V7 I',1.5,'march folk'],['I vi IV.V I',2,'modern'],['I IV iv I',1,'melancholic solemn chorale'],['I bVII IV I',1.5,'heroic modal medieval'],
     ['I IV IV.V I',1.5,'basic royal']],
  B:[['vi iii IV V',2.5,'classic modern'],['IV I VV V',2.5,'royal classic orch'],['vi IV ii V',2.5,'classic orch'],['V vi IV V',1.5,'modern'],
     ['IV IV I V',2,'folk basic march'],['vi vi IV V',1.5,'melancholic modern'],['iii vi ii V',1.5,'classic'],['IV iv I V',1,'melancholic solemn'],
     ['bVI bVII V V',1.2,'heroic mysterious'],['IV I bVII V',1.2,'medieval modal'],['vi bVI bVII V',1,'mysterious'],['IV V iii vi.V',1,'modern heroic'],
     ['ii V I V',1.5,'march basic'],['IV.V iii.vi ii V',1,'chorale classic']],
  R:[['I IV I64.V I',3,'basic royal classic'],['I vi IV.V I',2,'modern'],['I iii IV.V7 I',2,'classic orch'],['IV I ii.V7 I',2,'classic chorale'],
     ['I VV IV.V I',2,'orch royal'],['vi IV V I',2,'modern heroic'],['I bVI bVII I',1.5,'heroic mysterious'],['I IV V I',2.5,'basic folk march'],
     ['I bVII IV I',1.2,'medieval modal heroic'],['IV iv I I',1,'melancholic solemn']],
  E2:[['IV I',2,'plagal royal chorale solemn peaceful'],['V7 I',3,'classic march basic orch'],['bVII I',1.5,'modal medieval heroic'],['iv I',1,'melancholic solemn'],['ii.V7 I',1.5,'classic']],
  E3:[['IV V7 I',2.5,'basic classic march orch'],['ii V7 I',2,'classic'],['IV iv I',1.5,'plagal solemn melancholic chorale'],['bVI bVII I',1.5,'heroic mysterious'],['IV I64.V I',2,'royal orch']]
};
/* the chords of the styles that came later (rock, K-pop, cyberpunk: ST[..].xp), offered only in them, so the older
   styles draw from exactly the lists above */
const XPROG={
  A:[['I V vi IV',3,'pop rock'],['vi IV I V',3,'pop cyber'],['I IV vi V',2,'pop'],['I bVII IV I',2.2,'rock'],['vi iii IV I',1.4,'pop'],['I vi iii bVII',1.6,'cyber'],['vi V IV V',1.6,'rock cyber']],
  C:[['I V IV.V I',3,'pop rock'],['vi IV V I',2.6,'pop cyber'],['I bVII IV I',2.2,'rock'],['vi IV ii.V I',1.5,'pop'],['vi bVI bVII I',1.6,'cyber rock']],
  B:[['IV V iii vi',2.2,'pop'],['IV IV V V',2,'rock pop'],['vi IV I V',2.5,'pop cyber'],['bVI bVII IV V',1.6,'rock cyber'],['ii IV vi V',1.4,'pop']],
  R:[['IV V vi I',2,'pop'],['I V vi.IV I',2.5,'pop rock'],['vi IV V I',3,'pop cyber'],['I bVII IV I',2,'rock'],['IV I V I',2,'rock pop']],
  E2:[['V I',2,'pop rock cyber'],['IV I',2,'pop rock'],['bVII I',2,'rock cyber']],
  E3:[['IV V I',2,'pop rock'],['bVI bVII I',2,'rock cyber'],['vi V I',1.5,'pop']]
};
/* the Conservatory's styles' chords (ST[..].yp), each style drawing from its own lists alone: A and B end on the
   dominant, C, R and the codas on the tonic, as above */
const YPROG={
  baroque:{
    A:[['I.V vi.iii IV.I IV.V',2.5,'baroque'],['I.IV vii.iii vi.ii V',2,'baroque'],['I V6 vi V',1.5,'baroque']],
    C:[['vi ii V7 I',2.5,'baroque'],['IV.vii iii.vi ii.V I',2,'baroque'],['I V6 IV6.V7 I',1.5,'baroque']],
    B:[['vi.iii IV.I ii V',2,'baroque'],['ii V iii vi.V',1.5,'baroque'],['IV I6 ii V',1.5,'baroque']],
    R:[['vi.iii IV.I ii.V7 I',2.5,'baroque'],['I.IV vii.iii vi.V7 I',2,'baroque']],
    E2:[['V7 I',2,'baroque'],['IV.V7 I',1.5,'baroque']],
    E3:[['ii V7 I',2,'baroque'],['IV I64.V7 I',1.5,'baroque']]},
  shanty:{
    A:[['I I V V',2,'shanty'],['I bVII I V',2,'shanty'],['I IV I V',2,'shanty']],
    C:[['I bVII I.V I',2.5,'shanty'],['I IV V I',2,'shanty'],['IV I V I',1.5,'shanty']],
    B:[['IV I IV V',2,'shanty'],['bVII bVII I V',1.5,'shanty'],['IV IV I V',1.5,'shanty']],
    R:[['I bVII I.V I',2,'shanty'],['I IV I.V I',2,'shanty']],
    E2:[['V I',2,'shanty'],['bVII I',1.5,'shanty']],
    E3:[['IV V I',2,'shanty'],['bVII V I',1.5,'shanty']]},
  lullaby:{
    A:[['I IV I V',2,'lullaby'],['I vi IV V',2,'lullaby'],['I I6 IV V',1.5,'lullaby']],
    C:[['I IV V I',2,'lullaby'],['IV I V7 I',2,'lullaby'],['I vi IV.V I',1.5,'lullaby']],
    B:[['IV I IV V',2,'lullaby'],['vi IV I V',2,'lullaby']],
    R:[['I IV I.V I',2,'lullaby'],['IV iv I I',1.2,'lullaby']],
    E2:[['IV I',2.5,'lullaby'],['V7 I',1.5,'lullaby']],
    E3:[['IV iv I',2,'lullaby'],['IV V I',1.5,'lullaby']]},
  opera:{
    A:[['I iii IV V',2,'opera'],['I V6 vi IV.V',2,'opera'],['I bVI IV V',1.5,'opera'],['I vi ii7 V',1.5,'opera']],
    C:[['IV V7 vi.IV I',2,'opera'],['I vi IV.V7 I',2,'opera'],['IV iv I64.V7 I',2,'opera']],
    B:[['vi iii IV V',2,'opera'],['iv I bVI V',1.5,'opera'],['vi IV ii V',1.5,'opera']],
    R:[['IV iv I64.V7 I',2,'opera'],['I vi IV.V7 I',2,'opera'],['I bVI bVII.V I',1.5,'opera']],
    E2:[['V7 I',2,'opera'],['iv I',1.5,'opera']],
    E3:[['IV I64.V7 I',2,'opera'],['bVI V7 I',1.5,'opera']]},
  bigband:{
    A:[['I vi ii7 V7',3,'swing'],['ii7 V7 I V',2,'swing'],['I IV I V7',1.5,'swing'],['I VV ii7 V7',2,'swing']],
    C:[['I vi ii7.V7 I',3,'swing'],['ii7 V7 I I',2,'swing'],['I VV ii7.V7 I',2,'swing']],
    B:[['VV VV ii7 V7',2,'swing'],['IV iv iii vi.V',1.5,'swing'],['ii7 V7 iii vi.V',1.5,'swing']],
    R:[['I vi ii7.V7 I',2.5,'swing'],['I VV ii7.V7 I',2,'swing']],
    E2:[['V7 I',2.5,'swing'],['ii7.V7 I',2,'swing']],
    E3:[['ii7 V7 I',2.5,'swing'],['VV ii7.V7 I',2,'swing']]},
  tango:{
    A:[['I iv V V',2,'tango'],['I bVII bVI V',2.5,'tango'],['I iv I V',1.5,'tango']],
    C:[['I iv V7 I',2.5,'tango'],['bVI bVII.V7 I I',2,'tango'],['I bVII bVI.V7 I',2,'tango']],
    B:[['iv iv I V',2,'tango'],['bVI bVI V V',1.5,'tango']],
    R:[['I bVII bVI.V7 I',2.5,'tango'],['iv I V7 I',2,'tango']],
    E2:[['V7 I',2.5,'tango'],['iv I',1.5,'tango']],
    E3:[['iv V7 I',2.5,'tango'],['bVI V7 I',2,'tango']]},
  /* the third edition's eight (7 December 2026), each its own as the Conservatory's are */
  mariachi:{
    A:[['I I V V',2,'mariachi'],['I IV V7 V',2,'mariachi'],['I V7 V7 V',1.5,'mariachi']],
    C:[['I IV V7 I',2.5,'mariachi'],['IV I V7 I',2,'mariachi'],['I V7 IV.V7 I',1.5,'mariachi']],
    B:[['IV IV I V',2,'mariachi'],['vi IV V7 V',1.5,'mariachi'],['IV I ii V7',1.5,'mariachi']],
    R:[['I IV I.V7 I',2.5,'mariachi'],['IV V7 I I',2,'mariachi']],
    E2:[['V7 I',2.5,'mariachi'],['IV I',1,'mariachi']],
    E3:[['IV V7 I',2.5,'mariachi'],['ii V7 I',1.5,'mariachi']]},
  samba:{
    A:[['I vi ii7 V7',2.5,'samba'],['I VV ii7 V7',2,'samba'],['ii7 V7 I V',1.5,'samba']],
    C:[['I vi ii7.V7 I',2.5,'samba'],['ii7 V7 I I',2,'samba'],['IV iv I.V7 I',1.5,'samba']],
    B:[['IV iv iii vi.V',1.5,'samba'],['ii7 V7 iii V7',2,'samba'],['vi ii7 V7 V',1.5,'samba']],
    R:[['I vi ii7.V7 I',2.5,'samba'],['I VV ii7.V7 I',2,'samba']],
    E2:[['V7 I',2.5,'samba'],['ii7.V7 I',2,'samba']],
    E3:[['ii7 V7 I',2.5,'samba'],['IV iv I',1.5,'samba']]},
  reggae:{
    A:[['I IV I V',2,'reggae'],['I I IV V',2,'reggae'],['I vi IV V',2,'reggae'],['I bVII IV V',1.5,'reggae']],
    C:[['I IV V I',2.5,'reggae'],['IV V I I',2,'reggae'],['I bVII IV I',1.5,'reggae']],
    B:[['IV IV I V',2,'reggae'],['vi IV I V',2,'reggae'],['ii V iii V',1,'reggae']],
    R:[['I IV V I',2.5,'reggae'],['IV I V I',2,'reggae']],
    E2:[['V I',2,'reggae'],['IV I',2,'reggae']],
    E3:[['IV V I',2.5,'reggae'],['bVII IV I',1.5,'reggae']]},
  reel:{
    A:[['I bVII I V',2.5,'reel'],['I I IV V',2,'reel'],['I IV I V',2,'reel'],['I vi IV V',1.5,'reel']],
    C:[['I bVII I.V I',2.5,'reel'],['I IV V I',2,'reel'],['IV I IV.V I',1.5,'reel']],
    B:[['IV I IV V',2,'reel'],['vi IV I V',1.5,'reel'],['bVII bVII I V',1.5,'reel']],
    R:[['I bVII I.V I',2.5,'reel'],['I IV I.V I',2,'reel']],
    E2:[['V I',2,'reel'],['bVII I',1.5,'reel']],
    E3:[['IV V I',2,'reel'],['bVII V I',1.5,'reel']]},
  gospel:{
    A:[['I IV I6 V',2,'gospel'],['I I6 IV V',2,'gospel'],['I vi ii7 V7',2,'gospel'],['I IV iii vi.V',1.5,'gospel']],
    C:[['IV I I64.V7 I',2.5,'gospel'],['I IV iv I',2,'gospel'],['ii7 V7 I I',1.5,'gospel']],
    B:[['IV iv I vi.V',2,'gospel'],['vi ii7 IV V',1.5,'gospel'],['IV IV6 I V',1.5,'gospel']],
    R:[['IV iv I64.V7 I',2.5,'gospel'],['I IV iv.V7 I',2,'gospel']],
    E2:[['IV I',2.5,'gospel'],['iv I',1.5,'gospel']],
    E3:[['IV iv I',2.5,'gospel'],['IV I64.V7 I',2,'gospel']]},
  chiptune:{
    A:[['I V vi IV.V',2,'chip'],['vi IV I V',2,'chip'],['I bVI bVII V',2,'chip'],['I iii IV V',1.5,'chip']],
    C:[['I V IV.V I',2.5,'chip'],['vi IV V I',2,'chip'],['bVI bVII.V I I',2,'chip']],
    B:[['IV V iii vi.V',1.5,'chip'],['bVI bVII bVI V',2,'chip'],['IV IV V V',1.5,'chip']],
    R:[['I V vi.IV I',2.5,'chip'],['bVI bVII.V I I',2,'chip'],['IV V vi.V I',1.5,'chip']],
    E2:[['V I',2,'chip'],['bVII I',2,'chip']],
    E3:[['IV V I',2,'chip'],['bVI bVII I',2,'chip']]},
  epic:{
    A:[['I bVI bVII V',2.5,'epic'],['vi IV I V',2,'epic'],['I iii vi V',1.5,'epic'],['I bVI iv V',1.5,'epic']],
    C:[['vi IV I.V I',2,'epic'],['bVI bVII.V I I',2.5,'epic'],['IV iv I.V I',1.5,'epic']],
    B:[['vi vi IV V',2,'epic'],['bVI bVI bVII V',2,'epic'],['iv iv bVI V',1.5,'epic']],
    R:[['I bVI bVII I',2.5,'epic'],['vi IV V I',2,'epic'],['bVI bVII.V I I',2,'epic']],
    E2:[['bVII I',2,'epic'],['V I',2,'epic']],
    E3:[['bVI bVII I',2.5,'epic'],['iv V I',1.5,'epic']]},
  space:{
    A:[['I VV IV V',2,'space'],['Isus I vi Vsus.V',2,'space'],['I iii IV V',1.5,'space']],
    C:[['IV I Vsus.V I',2.5,'space'],['I VV IV I',2,'space'],['vi IV Isus I',1.5,'space']],
    B:[['vi IV vi V',2,'space'],['IV IV iii V',1.5,'space'],['bVI bVII bVI V',1.5,'space']],
    R:[['IV I Vsus.V I',2.5,'space'],['I VV IV.V I',2,'space']],
    E2:[['IV I',2.5,'space'],['Vsus I',1.5,'space']],
    E3:[['IV Isus I',2,'space'],['bVI bVII I',2,'space']]},
  /* Music hall (14 December 2026): I, IV and V and the turnarounds of a singalong, a secondary dominant now and then,
     the bridge's chain of them (III7 VI7 VV7 V7) and the sentimental minor iv */
  musichall:{
    A:[['I IV I V',2,'musichall'],['I VI7 ii7 V7',2.5,'musichall'],['I I7 IV VV7.V7',2,'musichall'],['I III7 vi VV7.V7',1.5,'musichall']],
    C:[['I IV I.V7 I',2.5,'musichall'],['IV I VV7.V7 I',2,'musichall'],['I VI7 ii7.V7 I',2,'musichall']],
    B:[['IV I VV7 V7',2,'musichall'],['III7 VI7 VV7 V7',1.5,'musichall'],['IV iv I V7',1.5,'musichall']],
    R:[['I VI7 ii7.V7 I',2.5,'musichall'],['I I7 IV.V7 I',2,'musichall'],['IV.iv I VV7.V7 I',1.5,'musichall']],
    E2:[['V7 I',2.5,'musichall'],['VV7.V7 I',2,'musichall']],
    E3:[['VI7 VV7.V7 I',2,'musichall'],['IV V7 I',2,'musichall'],['ii7 V7 I',1.5,'musichall']]},
  /* Skald's Hall (23 December 2026): open fifths on the tonic, the flat seventh beside it, a plain v in place of the
     leading note, and the long fall by bVI and bVII to end a verse */
  skald:{
    A:[['I5 bVII I5 v',2.5,'skald'],['I5 IV bVII v',2,'skald'],['I5 I5 bVII V5',2,'skald'],['I bVII IV v',1.5,'skald']],
    C:[['I5 bVII IV I5',2.5,'skald'],['bVI bVII I5 I5',2,'skald'],['IV bVII v I5',1.5,'skald']],
    B:[['bVI bVII I5 v',2,'skald'],['IV IV bVII V5',2,'skald'],['iii bVII IV v',1.5,'skald']],
    R:[['I5 bVII bVI.bVII I5',2.5,'skald'],['IV bVII I5 I5',2,'skald'],['I5 IV.bVII v I5',1.5,'skald']],
    E2:[['bVII I5',2.5,'skald'],['v I5',1.5,'skald']],
    E3:[['bVI bVII I5',2.5,'skald'],['IV bVII I5',2,'skald']]},
  /* Roller Rink (24 December 2026): the round that never rests (IV V iii vi), two chords to the bar where it turns for
     home, and falls by fifths in between */
  rink:{
    A:[['IV V iii.vi V7',2.5,'rink'],['I vi ii7 V7',2,'rink'],['IV iii ii7 V7',2,'rink'],['vi IV ii7 V7',1.5,'rink']],
    C:[['IV.V iii.vi ii7.V7 I',2.5,'rink'],['IV V7 iii.vi I',2,'rink'],['ii7 V7 I I',1.5,'rink']],
    B:[['vi III7 IV V7',2,'rink'],['ii7 iii IV V7',2,'rink'],['IV iv iii.VI7 ii7.V7',1.5,'rink']],
    R:[['IV.V iii.vi ii7.V7 I',2.5,'rink'],['IV V iii.vi I',2,'rink'],['ii7.V7 iii.vi IV.V7 I',1.5,'rink']],
    E2:[['V7 I',2.5,'rink'],['IV.V7 I',2,'rink']],
    E3:[['ii7 V7 I',2.5,'rink'],['IV V7 I',2,'rink']]},
  /* Danse Macabre (25 December 2026): the keynote and the chord a step below it, whose outer notes are the devil's
     interval, going round and round; a turn to the brighter side in between, and always the dominant to come home by */
  macabre:{
    A:[['I vii I V7',2.5,'macabre'],['I bVII bVI V7',2,'macabre'],['I iv vii V7',2,'macabre'],['I I vii V7',1.5,'macabre']],
    C:[['I vii iv.V7 I',2.5,'macabre'],['I bVI vii.V7 I',2,'macabre'],['iv I V7 I',1.5,'macabre']],
    B:[['bVI bVII iii V7',2,'macabre'],['iv vii I V7',2,'macabre'],['bVI iv VV7 V7',1.5,'macabre']],
    R:[['I vii I.V7 I',2.5,'macabre'],['bVI iv vii.V7 I',2,'macabre'],['I bVII bVI.V7 I',1.5,'macabre']],
    E2:[['V7 I',2.5,'macabre'],['vii I',2,'macabre']],
    E3:[['iv V7 I',2.5,'macabre'],['bVI vii I',2,'macabre']]},
  /* Summer Festival (28 December 2026): a ring dance has few chords and comes back to the same place */
  matsuri:{
    A:[['I vi I V',2.5,'matsuri'],['I IV I V',2,'matsuri'],['I I vi V',2,'matsuri'],['vi IV I V',1.5,'matsuri']],
    C:[['I vi ii.V I',2.5,'matsuri'],['I IV V I',2,'matsuri'],['vi IV V I',1.5,'matsuri']],
    B:[['vi vi IV V',2.5,'matsuri'],['IV I ii V',2,'matsuri'],['vi iii IV V',1.5,'matsuri']],
    R:[['I IV I.V I',2.5,'matsuri'],['vi IV ii.V I',2,'matsuri'],['I vi IV.V I',1.5,'matsuri']],
    E2:[['V I',2.5,'matsuri'],['IV I',2,'matsuri']],
    E3:[['ii V I',2.5,'matsuri'],['IV V I',2,'matsuri']]},
  /* Table Music (29 December 2026): the plain chords of a ballroom, with a slide into the fifth when the cake comes in */
  tablemusic:{
    A:[['I I V7 V7',2.5,'tablemusic'],['I vi ii V7',2.5,'tablemusic'],['I VV7 ii V7',2,'tablemusic'],['I IV VV7 V7',1.5,'tablemusic']],
    C:[['I I V7 I',2.5,'tablemusic'],['I vi ii.V7 I',2.5,'tablemusic'],['IV I V7 I',2,'tablemusic'],['I VV7 V7 I',1.5,'tablemusic']],
    B:[['IV I VV7 V7',2.5,'tablemusic'],['vi iii IV V7',2,'tablemusic'],['iii vi VV7 V7',2,'tablemusic']],
    R:[['I IV I.V7 I',2.5,'tablemusic'],['IV I ii.V7 I',2,'tablemusic'],['vi VV7 V7 I',1.5,'tablemusic']],
    E2:[['V7 I',2.5,'tablemusic'],['IV I',1.5,'tablemusic']],
    E3:[['ii V7 I',2.5,'tablemusic'],['VV7 V7 I',2,'tablemusic']]},
  /* Midnight Galop (9 January 2027): a ballroom's chords in a hurry, with a long way round to the dominant */
  galop:{
    A:[['I I ii V7',2.5,'galop'],['I VI7 ii V7',2.5,'galop'],['I IV I V7',2,'galop'],['I vi VV7 V7',2,'galop']],
    C:[['I I ii.V7 I',2.5,'galop'],['I VI7 ii.V7 I',2.5,'galop'],['IV I V7 I',2,'galop'],['I VV7 V7 I',1.5,'galop']],
    B:[['vi III7 vi V7',2.5,'galop'],['IV I VV7 V7',2,'galop'],['vi ii VV7 V7',2,'galop']],
    R:[['I7 IV I.V7 I',2.5,'galop'],['IV I ii.V7 I',2,'galop'],['VI7 ii V7 I',2,'galop']],
    E2:[['V7 I',2.5,'galop'],['ii.V7 I',2,'galop']],
    E3:[['ii V7 I',2.5,'galop'],['IV V7 I',2,'galop']]}
};

/* ── the styles ── */
const RH={
  orch:{u:3,m:['6 2 4 4','8 4 4','4 4 4 4','12 4','4 2 2 8','6 2 8'],f:['4 4 4 4','6 2 4 4','2 2 4 4 4','8 4 4','4 4 8','4 2 2 4 4'],h:['8 8','12 4','4 4 8'],e:['16','12 4'],p:['4','2 2']},
  march:{u:3,m:['3 1 4 3 1 4','4 3 1 4 4','3 1 3 1 4 4','6 2 4 4','4 4 3 1 4'],f:['3 1 4 4 4','4 4 4 4','2 2 4 4 4','3 1 3 1 3 1 4','6 2 3 1 4'],h:['4 4 8','3 1 4 8','8 8'],e:['8 8','4 4 8','16'],p:['3 1','4','2 2']},
  hymn:{u:3,m:['8 4 4','6 2 4 4','4 4 4 4','8 8','12 4'],f:['4 4 4 4','6 2 4 4','4 4 8','8 4 4'],h:['8 8','12 4','4 4 8'],e:['16','8 8'],p:['4']},
  rev:{u:3,m:['3 1 4 4 4','3 1 3 1 4 4','6 2 6 2','4 4 3 1 4','2 2 2 2 4 4'],f:['3 1 4 3 1 4','4 4 4 4','6 2 4 4','2 2 4 4 4'],h:['4 4 8','6 2 8','8 8'],e:['8 8','4 4 8','16'],p:['3 1','2 1 1','4']},
  classical:{u:3,m:['4 4 4 4','6 2 4 4','2 2 2 2 4 4','4 2 2 8','8 4 4'],f:['2 2 2 2 4 4','4 4 4 4','4 2 2 4 4','6 2 4 4'],h:['4 4 8','8 8','6 2 8'],e:['8 8','16','4 4 8'],p:['4','2 2']},
  modern:{u:3,m:['6 6 4','4 4 8','8 4 4','2 4 2 8','6 2 8'],f:['4 4 4 4','6 6 4','4 4 8','8 4 4','2 2 4 8'],h:['8 8','12 4','4 12'],e:['16','8 8'],p:['4','2 2']},
  medieval:{u:3,m:['4 4 4','8 4','6 2 4','4 2 2 4','2 2 4 4'],f:['4 4 4','2 2 4 4','4 2 2 4','6 2 4'],h:['8 4','12','4 8'],e:['12','8 4'],p:['4','2 2']},
  folk:{u:4,m:['2 1 2 1 3 3','3 2 1 3 3','2 1 2 1 2 1 2 1','3 3 2 1 3','2 1 3 2 1 3'],f:['2 1 2 1 2 1 2 1','3 3 3 3','2 1 2 1 3 3','3 2 1 2 1 3'],h:['3 3 6','6 6','2 1 3 6'],e:['12','6 6'],p:['1','2 1']},
  chorale:{u:3,m:['8 8','4 4 8','8 4 4','4 4 4 4'],f:['4 4 4 4','8 4 4','4 4 8'],h:['8 8','12 4'],e:['16'],p:['4']},
  fanfare:{u:3,m:['T T T 4 T T T 4','T T T 4 8','4 T T T 8','6 2 T T T 4','T T T 4 4 4'],f:['4 4 4 4','T T T 4 4 4','6 2 4 4','4 4 T T T 4'],h:['T T T 4 8','8 8','4 4 8'],e:['16','T T T 12'],p:['T T T','3 1']},
  waltz:{u:3,m:['8 4','4 4 4','6 2 4','12'],f:['4 4 4','8 4','2 2 4 4','6 2 4'],h:['12','8 4'],e:['12'],p:['4']},
  rock:{u:3,m:['4 4 4 4','6 2 4 4','2 2 4 4 4','4 2 2 8','6 6 4','3 3 2 4 4'],f:['2 2 2 2 4 4','4 4 4 4','6 6 4','4 4 2 2 4','3 3 2 8'],h:['8 8','6 6 4','12 4','4 4 8'],e:['16','8 8'],p:['4','2 2']},
  pop:{u:3,m:['3 3 2 4 4','6 2 2 2 4','2 2 3 3 2 4','4 3 3 2 4','3 3 4 2 4'],f:['2 2 2 2 3 3 2','3 3 2 2 2 4','4 4 3 3 2','2 2 4 2 2 4'],h:['6 2 8','3 3 2 8','8 8'],e:['16','8 8'],p:['2 2','3 1','4']},
  cyber:{u:3,m:['4 4 4 4','6 6 4','3 3 3 3 4','6 2 4 4','2 2 2 2 8'],f:['2 2 2 2 2 2 2 2','4 4 4 4','6 6 4','3 3 2 2 2 4'],h:['8 8','6 6 4','12 4'],e:['16'],p:['2 2','4']},
  /* the Conservatory's: running notes, a sea stomp in twelve, a cradle's three, an aria's held notes, swung eighths and the tango's 3-3-2 */
  baroque:{u:3,m:['2 2 2 2 4 4','4 2 2 4 4','2 2 2 2 2 2 4','6 2 2 2 4','4 4 2 2 4'],f:['2 2 2 2 2 2 2 2','4 2 2 2 2 4','2 2 4 2 2 4','4 4 4 4'],h:['4 4 8','6 2 8','2 2 4 8'],e:['16','12 4'],p:['2 2','4']},
  shanty:{u:4,m:['3 3 3 3','2 1 2 1 3 3','3 2 1 6','6 3 3','2 1 3 2 1 3'],f:['3 3 2 1 3','2 1 2 1 3 3','3 3 3 3','3 2 1 3 3'],h:['6 6','3 3 6','9 3'],e:['12','6 6'],p:['3','2 1']},
  lullaby:{u:3,m:['8 4','4 4 4','6 2 4','12','4 8'],f:['4 4 4','8 4','6 2 4'],h:['12','8 4'],e:['12'],p:['4']},
  aria:{u:3,m:['12 2 2','6 2 8','8 4 4','4 4 8','12 4'],f:['6 2 4 4','4 4 4 4','8 4 4','2 2 4 8'],h:['16','12 4','8 8'],e:['16'],p:['4','2 2']},
  swing:{u:4,m:['2 1 2 1 2 1 3','3 2 1 3 3','2 1 3 2 1 3','6 2 1 3','2 1 2 1 6'],f:['2 1 2 1 2 1 2 1','3 3 2 1 3','2 1 2 1 3 3'],h:['3 3 6','6 6','2 1 9'],e:['12','6 6'],p:['2 1','1']},
  tango:{u:3,m:['3 3 2 4 4','6 6 4','4 2 2 4 4','3 3 2 8','2 2 2 2 4 4'],f:['3 3 2 2 2 4','6 2 4 4','3 3 2 4 4'],h:['6 6 4','12 4','3 3 10'],e:['16','12 4'],p:['2 2','3 1']},
  /* the third edition's: a ranchera's three, samba's syncopations, reggae's lazy four, a reel's running eighths, gospel's
     twelve, chiptune's quick steps, the epic's broad notes and space's long ones */
  ranch:{u:3,m:['4 4 4','6 2 4','8 4','4 2 2 4','2 2 4 4'],f:['4 4 4','2 2 2 2 4','6 2 4','4 2 2 2 2'],h:['8 4','12','4 8'],e:['12','8 4'],p:['4','2 2']},
  samba:{u:3,m:['3 3 2 4 4','2 3 3 4 4','3 3 2 2 2 4','4 3 3 2 4','2 2 3 3 2 4'],f:['3 3 2 3 3 2','2 2 2 2 3 3 2','3 3 4 3 3'],h:['3 3 2 8','6 2 8','4 4 8'],e:['16','8 8'],p:['2 2','3 1']},
  reggae:{u:3,m:['4 4 4 4','6 2 4 4','4 2 2 8','2 2 4 8','8 4 4'],f:['4 4 4 4','2 2 4 4 4','6 2 8','4 4 2 2 4'],h:['8 8','4 4 8','12 4'],e:['16','8 8'],p:['2 2','4']},
  reel:{u:3,m:['2 2 2 2 2 2 2 2','4 2 2 2 2 2 2','2 2 2 2 4 4','4 2 2 4 2 2','2 2 4 2 2 4'],f:['2 2 2 2 2 2 2 2','2 2 2 2 2 2 4','4 4 2 2 2 2'],h:['2 2 2 2 4 4','4 4 8','2 2 4 8'],e:['16','8 8'],p:['2 2','2']},
  gospel:{u:4,m:['3 3 3 3','2 1 3 3 3','3 2 1 6','6 3 3','2 1 2 1 3 3'],f:['3 3 2 1 3','2 1 2 1 2 1 3','3 3 3 3','6 2 1 3'],h:['6 6','3 3 6','9 3'],e:['12','6 6'],p:['3','2 1']},
  chip:{u:3,m:['2 2 2 2 4 4','4 2 2 4 4','2 2 2 2 2 2 4','3 3 2 4 4','4 4 2 2 4'],f:['2 2 2 2 2 2 2 2','4 4 4 4','3 3 2 2 2 4','2 2 4 2 2 4'],h:['4 4 8','8 8','3 3 2 8'],e:['16','8 8'],p:['2 2','4']},
  epic:{u:3,m:['8 4 4','6 2 8','4 4 8','12 4','8 8'],f:['4 4 4 4','6 2 4 4','8 4 4','4 4 8'],h:['8 8','12 4','16'],e:['16'],p:['4','2 2']},
  space:{u:3,m:['8 8','12 4','16','8 4 4','4 12'],f:['8 8','4 4 8','12 4'],h:['16','8 8'],e:['16'],p:['4']},
  /* Music hall's: dotted skips (3 1), plain steps to sing on, a held note at the end of a line and an upbeat to come in on */
  musichall:{u:3,m:['3 1 3 1 4 4','4 4 3 1 4','6 2 4 4','3 1 4 8','4 3 1 4 4','2 2 4 4 4'],f:['4 4 4 4','3 1 3 1 3 1 4','3 1 4 4 4','4 4 8','6 2 3 1 4'],h:['4 4 8','3 1 4 8','8 8','12 4'],e:['16','12 4'],p:['3 1','4','2 2']},
  /* Skald's Hall's: a line spoken more than sung, two long stresses and a run between them, and a breath at the end */
  skald:{u:3,m:['4 2 2 4 4','6 2 8','4 4 2 2 4','8 2 2 4','6 2 4 4'],f:['4 2 2 4 4','2 2 4 4 4','4 4 4 4','6 2 2 2 4'],h:['8 8','12 4','4 12'],e:['16'],p:['4','2 2']},
  /* Roller Rink's: a tune that leans over the beat and lands long, with a run of eighths to come round */
  rink:{u:3,m:['6 2 4 4','6 2 8','3 3 2 4 4','4 2 2 6 2','2 2 4 6 2'],f:['2 2 2 2 4 4','3 3 2 2 2 4','6 2 2 2 4','4 4 2 2 4'],h:['12 4','6 2 8','8 8'],e:['16','12 4'],p:['2 2','4']},
  /* Danse Macabre's: a hop on the first beat, then running notes, the bow never leaving the string */
  macabre:{u:3,m:['3 1 2 2 4','4 2 2 2 2','2 2 2 2 4','3 1 4 4','6 2 4'],f:['2 2 2 2 2 2','3 1 2 2 2 2','4 2 2 4','2 2 4 4'],h:['4 8','2 2 8','12'],e:['12','4 8'],p:['2 2','1 1 2','4']},
  /* Summer Festival's: step, step, and a skip; the skip is a dotted pair */
  matsuri:{u:3,m:['3 1 4 4 4','4 4 3 1 4','3 1 3 1 4 4','4 3 1 8'],f:['4 4 4 4','3 1 3 1 8','4 3 1 4 4','3 1 3 1 3 1 4'],h:['8 8','4 4 8','12 4'],e:['16','8 8','4 12'],p:['3 1','4','4 4']},
  /* Table Music's: three taps to a bar, a run of short ones, and a long one while the spoon goes round the rim */
  tablemusic:{u:3,m:['4 4 4','4 2 2 4','2 2 4 4','8 4','6 2 4'],f:['2 2 2 2 4','2 2 2 2 2 2','4 2 2 2 2'],h:['8 4','12'],e:['12','4 8'],p:['4','2 2']},
  /* Midnight Galop's: long, short-short, and no time to look behind */
  galop:{u:3,m:['2 1 1 2 2 4 4','2 2 2 2 4 4','4 2 1 1 4 4','4 2 2 2 2 4','2 1 1 4 2 2 4'],f:['2 1 1 2 1 1 2 2 4','2 2 2 2 2 2 4','2 1 1 2 2 2 2 2 2'],h:['4 4 8','2 2 4 8','8 8'],e:['16','4 12'],p:['2 2','2 1 1','4']},
  /* the time signatures a player sets over any style (MT): six to the bar in two, five in three and two, seven in 2+2+3 */
  m68:{u:4,m:['2 1 2 1','3 3','2 1 3','3 2 1','1 1 1 3'],f:['2 1 2 1','3 2 1','1 1 1 2 1','2 1 1 1 1'],h:['3 3','6','2 1 3'],e:['6','3 3'],p:['1','2 1']},
  m54:{u:3,m:['6 2 4 4 4','4 4 4 8','8 4 4 4','4 2 2 4 4 4','6 2 8 4'],f:['4 4 4 4 4','2 2 4 4 4 4','6 2 4 8','4 4 2 2 8'],h:['8 4 8','12 8','4 4 12'],e:['20','12 8'],p:['4','2 2']},
  m78:{u:3,m:['4 4 6','2 2 4 6','4 2 2 4 2','4 4 4 2','6 2 6'],f:['2 2 2 2 2 2 2','4 4 2 2 2','2 2 4 4 2'],h:['4 4 6','8 6'],e:['14','8 6'],p:['2 2','4']}
};
const rhTicks=(str,u)=>str.split(' ').map(x=>x==='T'?4:(+x)*u);
/* each style: its metre (beats a bar, and 2 or 3 to a beat), its rhythms, the tags its harmony leans on, who leads and
   who plays the bass, what each other instrument does, its drums, its intro, how likely an upbeat (pick) and a key lift */
const DEF_ACC={brass:'pad',strings:'pad',piano:'arp',organ:'pad',flute:'counter',harp:'arp',choir:'pad',horns:'pad',bells:'peal',glock:'dbl',
  guitar:'power',synth:'arp',synpad:'pad',epiano:'block',pipes:'drone',accord:'oompah',
  trumpet:'dbl',sax:'counter',harpsi:'alberti',marimba:'arp',steeldr:'arp',banjo:'arp',mandolin:'arp',sitar:'drone',koto:'arp',panflute:'counter',chip:'arp'};
const ST={
  orchestral:{bpb:4,sub:2,rh:'orch',tags:{orch:2,classic:1.3,royal:1.3,modern:1.2,basic:1,heroic:1.1},lead:['strings','brass','horns','flute','piano','organ','choir','harp','bells','glock'],
    bass:['strings','organ','brass','piano','horns','harp','choir'],acc:{},bp:'sust',dr:'orch',intro:'fanfare',pick:.45,peak:0,lift:.5},
  march:{bpb:4,sub:2,rh:'march',tags:{march:2.5,basic:1.6,classic:1},lead:['brass','horns','flute','strings','piano','organ','choir','harp','bells','glock'],
    bass:['brass','strings','organ','piano','horns','harp','choir'],acc:{brass:'stab',strings:'stab',piano:'stab',horns:'stab',flute:'dbl',choir:'pad',harp:'arp'},bp:'march',dr:'march',intro:'roll',pick:.6,peak:0,lift:.3},
  royal:{bpb:4,sub:2,rh:'hymn',tags:{royal:2.5,plagal:2,classic:1.3,orch:1.2,basic:1},lead:['brass','organ','strings','choir','horns','flute','piano','harp','bells','glock'],
    bass:['organ','strings','brass','piano','horns','harp','choir'],acc:{piano:'block',harp:'arp',flute:'counter'},bp:'sust',dr:'royal',intro:'fanfare',pick:.4,peak:-1,lift:.35,int4:1},
  medieval:{bpb:3,sub:2,rh:'medieval',tags:{medieval:3,modal:2.5,folk:1.5,basic:.6},lead:['flute','strings','choir','harp','brass','horns','organ','piano','bells','glock'],
    bass:['organ','strings','choir','harp','brass','horns','piano'],acc:{strings:'drone',organ:'drone',choir:'drone',brass:'drone',horns:'drone',harp:'arp',piano:'arp',flute:'counter'},bp:'drone',dr:'tabor',intro:'drone',pick:.3,peak:-1,lift:0,mode:1},
  folk:{bpb:4,sub:3,rh:'folk',tags:{folk:2.5,basic:2,plagal:1.2},lead:['flute','strings','harp','piano','choir','brass','horns','organ','glock','bells'],
    bass:['strings','harp','piano','organ','horns','brass','choir'],acc:{harp:'arp',piano:'arp',strings:'pad',flute:'dbl'},bp:'folk',dr:'folk',intro:'arp',pick:.5,peak:-1,lift:.2},
  revolutionary:{bpb:4,sub:2,rh:'rev',tags:{heroic:2,modern:1.5,march:1.5,melancholic:1.1},lead:['brass','strings','choir','horns','flute','piano','organ','harp','bells','glock'],
    bass:['strings','brass','piano','organ','horns','choir','harp'],acc:{strings:'pulse',piano:'pulse',brass:'stab',horns:'pad'},bp:'drive',dr:'rev',intro:'roll',pick:.8,peak:1,lift:.45},
  classical:{bpb:4,sub:2,rh:'classical',tags:{classic:3,basic:1,orch:1.2},lead:['strings','flute','piano','brass','horns','organ','harp','choir','glock','bells'],
    bass:['strings','piano','organ','brass','horns','harp','choir'],acc:{piano:'alberti',harp:'arp'},bp:'classic',dr:'classic',intro:'arp',pick:.4,peak:0,lift:.25},
  modern:{bpb:4,sub:2,rh:'modern',tags:{modern:3,heroic:1.4,orch:1.2},lead:['strings','brass','piano','choir','horns','flute','organ','harp','bells','glock'],
    bass:['strings','piano','organ','brass','horns','harp','choir'],acc:{piano:'arp',harp:'arp'},bp:'modern',dr:'modern',intro:'swell',pick:.2,peak:1,lift:.6},
  chorale:{bpb:4,sub:2,rh:'chorale',tags:{plagal:3,royal:2,chorale:2.5,classic:1.5,basic:1},lead:['organ','choir','brass','strings','horns','flute','piano','harp','bells','glock'],
    bass:['organ','choir','strings','brass','horns','piano','harp'],acc:{piano:'block',harp:'arp',flute:'counter'},bp:'sust',dr:'none',intro:'chord',pick:.5,peak:-1,lift:.3,int4:1},
  fanfare:{bpb:4,sub:2,rh:'fanfare',tags:{royal:2,heroic:2,march:1.5,orch:1.4},lead:['brass','horns','strings','flute','organ','piano','choir','harp','bells','glock'],
    bass:['brass','strings','organ','horns','piano','harp','choir'],acc:{strings:'pad',piano:'block',horns:'pad'},bp:'march',dr:'fanfare',intro:'fanfare',pick:.6,peak:1,lift:.4,int4:1},
  waltz:{bpb:3,sub:2,rh:'waltz',tags:{classic:2.5,basic:2,royal:1},lead:['strings','flute','piano','brass','horns','harp','choir','organ','glock','bells'],
    bass:['strings','piano','brass','horns','harp','organ','choir'],acc:{piano:'oompah',strings:'oompah',brass:'oompah',horns:'oompah',harp:'arp'},bp:'waltz',dr:'waltz',intro:'vamp',pick:.4,peak:0,lift:.3},
  /* the later three: their own chords too (xp), the drum kit's grooves (kt), sixteenth-note arpeggios (arpT), repeated notes (rep) */
  /* rock: a tune sung out over the guitar's power chords (the guitar leads only alone, and then plays its chords too) */
  rock:{bpb:4,sub:2,rh:'rock',xp:1,tags:{rock:3,pop:1.2,heroic:1.6,modal:1.4,modern:1.2,basic:1},lead:['brass','synth','strings','horns','choir','flute','piano','epiano','organ','accord','pipes','guitar','synpad','harp','bells','glock','bassgtr'],
    bass:['bassgtr','synth','strings','organ','piano','epiano','brass','horns','synpad','harp','choir','accord'],acc:{guitar:'power',strings:'pad',brass:'stab',horns:'pad',piano:'block',epiano:'block',organ:'pad',synth:'pad',synpad:'pad',choir:'pad'},
    bp:'drive',dr:'rock',kt:'rock',intro:'riff',introI:['guitar','synth','brass','horns'],pick:.35,peak:1,lift:.55,rep:2},
  kpop:{bpb:4,sub:2,rh:'pop',xp:1,tags:{pop:3,modern:1.5,heroic:1,basic:1},lead:['synth','epiano','piano','strings','guitar','flute','brass','choir','horns','synpad','bells','glock','accord','organ','harp','pipes','bassgtr'],
    bass:['bassgtr','synth','synpad','piano','epiano','strings','organ','brass','horns','harp','choir','accord'],acc:{synth:'arp',synpad:'pad',epiano:'block',piano:'block',guitar:'stab',strings:'pad',brass:'stab',horns:'stab',harp:'arp',flute:'counter',choir:'pad'},
    bp:'pop',dr:'pop',kt:'pop',intro:'vamp',pick:.55,peak:1,lift:.75,rep:2,arpT:3},
  /* cyberpunk: the guitar over the synth's arpeggios, or the synth alone */
  cyberpunk:{bpb:4,sub:2,rh:'cyber',xp:1,tags:{cyber:3,mysterious:1.6,modal:1.5,heroic:1.2,modern:1.2,rock:1},lead:['guitar','synth','epiano','strings','brass','choir','piano','synpad','horns','flute','organ','bells','glock','accord','harp','pipes','bassgtr'],
    bass:['bassgtr','synth','synpad','organ','strings','piano','epiano','brass','horns','harp','choir','accord'],acc:{synth:'arp',synpad:'pad',guitar:'power',epiano:'pulse',piano:'pulse',strings:'pad',organ:'pad',brass:'pad',horns:'pad',choir:'pad',harp:'arp'},
    bp:'octave',dr:'cyber',kt:'cyber',intro:'swell',pick:.25,peak:0,lift:.4,arpT:3}
};
/* the newer instruments in the older styles: a bass guitar always takes the bass, the others lead only after every
   instrument the style had, and each style has a groove for the drum kit. No anthem composed before has any of them,
   so none of its notes moves */
for(const [k,s] of Object.entries(ST)){if(s.xp)continue;
  s.lead=s.lead.concat(['guitar','synth','epiano','accord','pipes','synpad','bassgtr']);
  s.bass=['bassgtr'].concat(s.bass,['synth','synpad','epiano','accord']);
  s.kt={march:'march',revolutionary:'march',fanfare:'march',medieval:'waltz',waltz:'waltz',folk:'folk'}[k]||'ballad';}
/* the Conservatory's six (6 December 2026), added after the loop above: their chords are their own (yp: YPROG), and so are
   their lists, which name every instrument, a bass guitar first in every bass list as in the older styles */
Object.assign(ST,{
  /* baroque: running lines over a walking continuo, the keyboard in broken chords and the strings pulsing in eighths */
  baroque:{bpb:4,sub:2,rh:'baroque',yp:1,tags:{baroque:3},lead:['strings','organ','flute','brass','piano','harp','choir','horns','bells','glock','epiano','synth','accord','pipes','guitar','synpad','bassgtr'],
    bass:['bassgtr','organ','strings','piano','harp','brass','horns','choir','epiano','synpad','synth','accord'],acc:{organ:'pad',piano:'alberti',harp:'arp',strings:'pulse',brass:'pad',horns:'pad',flute:'counter',choir:'pad',epiano:'alberti'},
    bp:'classic',dr:'classic',kt:'ballad',intro:'arp',pick:.45,peak:0,lift:.3},
  /* sea shanty: twelve to the bar, a stamp on the deck, the accordion's oom-pah and voices in the chorus */
  shanty:{bpb:4,sub:3,rh:'shanty',yp:1,tags:{shanty:3},lead:['choir','accord','flute','strings','pipes','brass','horns','piano','guitar','harp','organ','epiano','synth','bells','glock','synpad','bassgtr'],
    bass:['bassgtr','strings','accord','piano','horns','brass','harp','organ','choir','epiano','synth','synpad'],acc:{accord:'oompah',strings:'pad',harp:'arp',piano:'oompah',guitar:'stab',choir:'pad',brass:'stab',horns:'pad',pipes:'drone',flute:'dbl'},
    bp:'folk',dr:'shanty',kt:'folk',intro:'vamp',pick:.6,peak:0,lift:.3},
  /* lullaby: three soft beats, a music box and a harp, nothing struck */
  lullaby:{bpb:3,sub:2,rh:'lullaby',yp:1,tags:{lullaby:3},lead:['glock','harp','flute','piano','bells','strings','epiano','choir','horns','organ','synpad','synth','accord','brass','guitar','pipes','bassgtr'],
    bass:['bassgtr','harp','piano','strings','organ','horns','choir','epiano','synpad','brass','synth','accord'],acc:{harp:'arp',piano:'arp',strings:'pad',glock:'dbl',bells:'peal',choir:'pad',epiano:'arp',synpad:'pad',organ:'pad',horns:'pad'},
    bp:'sust',dr:'none',kt:'waltz',intro:'arp',pick:.2,peak:-1,lift:0},
  /* opera: the voice holds its high notes over pulsing strings, and climbs */
  opera:{bpb:4,sub:2,rh:'aria',yp:1,tags:{opera:3},lead:['choir','strings','brass','flute','horns','organ','piano','harp','epiano','synth','bells','glock','accord','guitar','pipes','synpad','bassgtr'],
    bass:['bassgtr','strings','piano','organ','brass','horns','harp','choir','epiano','synpad','synth','accord'],acc:{strings:'pulse',piano:'arp',harp:'arp',brass:'pad',horns:'pad',flute:'counter',organ:'pad',choir:'pad',epiano:'arp'},
    bp:'sust',dr:'orch',kt:'ballad',intro:'swell',pick:.5,peak:1,lift:.6},
  /* big band: swung eighths, brass stabs on the off-beats and a walking bass */
  bigband:{bpb:4,sub:3,rh:'swing',yp:1,tags:{swing:3},lead:['brass','horns','epiano','piano','flute','strings','guitar','organ','choir','synth','accord','harp','bells','glock','pipes','synpad','bassgtr'],
    bass:['bassgtr','strings','piano','epiano','organ','brass','horns','harp','choir','synth','synpad','accord'],acc:{brass:'stab',horns:'stab',piano:'stab',epiano:'block',strings:'pad',guitar:'stab',organ:'pad',flute:'counter',synpad:'pad',choir:'pad'},
    bp:'classic',dr:'swing',kt:'swing',intro:'vamp',pick:.5,peak:1,lift:.5},
  /* tango: the 3-3-2 in the bass, the accordion's pulse and sharp stabs from the piano and strings */
  tango:{bpb:4,sub:2,rh:'tango',yp:1,tags:{tango:3},lead:['accord','strings','piano','flute','guitar','brass','horns','epiano','organ','choir','harp','synth','bells','glock','pipes','synpad','bassgtr'],
    bass:['bassgtr','piano','strings','accord','organ','brass','horns','harp','choir','synth','epiano','synpad'],acc:{piano:'stab',strings:'stab',accord:'pulse',guitar:'stab',harp:'arp',brass:'stab',horns:'stab',flute:'counter',organ:'pad',epiano:'stab'},
    bp:'pop',dr:'tango',kt:'tango',intro:'vamp',pick:.6,peak:0,lift:.3}
});
/* the third edition's instruments in every style before it: they lead only after every instrument the style had, and the
   harpsichord, the marimba, the chip and the saxophone may take the bass only after all the others. No recipe of
   version 1 holds any of them, so none of its notes moves */
const V2_LEAD=['trumpet','sax','harpsi','marimba','steeldr','banjo','mandolin','sitar','koto','panflute','chip'],V2_BASS=['harpsi','marimba','chip','sax'];
for(const s of Object.values(ST)){s.lead=s.lead.concat(V2_LEAD);s.bass=s.bass.concat(V2_BASS);}
/* the third edition's eight styles (7 December 2026), added after the loop above: their chords are their own (yp), and
   their lists name every instrument, a bass guitar first in each bass list. comp: chords chopped on the off-beats (sk,
   ticks in a bar); bp 'pat': a bass line on the bar's own pattern (bpp: tick, length, r root, 5 fifth, 8 octave) */
const ALL_LEAD=['brass','strings','piano','organ','flute','harp','choir','horns','bells','glock','guitar','synth','synpad','epiano','pipes','accord',
  'trumpet','sax','harpsi','marimba','steeldr','banjo','mandolin','sitar','koto','panflute','chip','bassgtr'];
const ALL_BASS=['bassgtr','strings','piano','organ','brass','horns','harp','choir','epiano','synth','synpad','accord','guitar','harpsi','marimba','chip','sax'];
/* a style's lists: the instruments it names first, then every other in the usual order */
const firsts=(L,all)=>L.concat(all.filter(i=>!L.includes(i)));
Object.assign(ST,{
  /* mariachi: a ranchera's three, the trumpets on top, the strings and the strummed mandolin on the off-beats */
  mariachi:{bpb:3,sub:2,rh:'ranch',yp:1,tags:{mariachi:3},lead:firsts(['trumpet','strings','flute','brass','choir','accord','sax','horns','guitar','mandolin','piano'],ALL_LEAD),
    bass:firsts(['bassgtr','harp','piano','strings','accord','guitar'],ALL_BASS),acc:{strings:'pad',harp:'arp',trumpet:'dbl',brass:'stab',horns:'stab',accord:'oompah',piano:'oompah',mandolin:'oompah',guitar:'oompah',banjo:'oompah',flute:'counter',choir:'pad',marimba:'arp'},
    bp:'waltz',dr:'waltz',kt:'waltz',intro:'fanfare',introI:['trumpet','brass','horns'],pick:.6,peak:1,lift:.4},
  /* samba: syncopated sixteenths, a surdo on the second beat and chords chopped around the beat */
  samba:{bpb:4,sub:2,rh:'samba',yp:1,tags:{samba:3},lead:firsts(['flute','sax','trumpet','marimba','steeldr','guitar','strings','brass','piano','epiano','synth','panflute'],ALL_LEAD),
    bass:firsts(['bassgtr','piano','epiano','marimba','strings','synth'],ALL_BASS),acc:{guitar:'comp',mandolin:'comp',banjo:'comp',piano:'comp',epiano:'comp',accord:'comp',marimba:'arp',steeldr:'arp',strings:'pad',brass:'stab',horns:'stab',trumpet:'stab',sax:'counter',flute:'counter',synpad:'pad',organ:'pad',choir:'pad'},
    bp:'pat',bpp:[[0,16,'r'],[18,6,'5'],[24,16,'r'],[42,6,'5']],sk:[0,9,18,24,33,42],dr:'samba',kt:'samba',intro:'vamp',pick:.5,peak:0,lift:.4},
  /* reggae: one drop, a heavy bass that leaves room, and the skank on every off-beat */
  reggae:{bpb:4,sub:2,rh:'reggae',yp:1,tags:{reggae:3},lead:firsts(['organ','sax','trumpet','guitar','synth','epiano','piano','flute','brass','strings','choir','steeldr'],ALL_LEAD),
    bass:firsts(['bassgtr','synth','organ','piano','epiano'],ALL_BASS),acc:{guitar:'comp',piano:'comp',epiano:'comp',organ:'comp',mandolin:'comp',banjo:'comp',accord:'comp',marimba:'comp',brass:'stab',horns:'stab',trumpet:'stab',sax:'counter',flute:'counter',strings:'pad',synpad:'pad',choir:'pad',steeldr:'arp'},
    bp:'pat',bpp:[[0,10,'r'],[18,6,'5'],[24,10,'r'],[36,6,'8'],[42,6,'5']],sk:[6,18,30,42],dr:'reggae',kt:'reggae',intro:'vamp',pick:.3,peak:-1,lift:.2},
  /* Celtic reel: a fiddle tune in running eighths over a bodhrán, banjo and mandolin picking along, pipes droning */
  reel:{bpb:4,sub:2,rh:'reel',yp:1,tags:{reel:3},lead:firsts(['strings','flute','pipes','banjo','mandolin','accord','panflute','harp','sax','trumpet','piano','guitar'],ALL_LEAD),
    bass:firsts(['bassgtr','strings','piano','harp','accord','guitar'],ALL_BASS),acc:{guitar:'stab',banjo:'arp',mandolin:'arp',accord:'oompah',harp:'arp',piano:'oompah',strings:'pad',pipes:'drone',flute:'dbl',panflute:'counter',choir:'pad',organ:'pad'},
    bp:'folk',dr:'bodhran',kt:'reel',intro:'arp',pick:.5,peak:0,lift:.3,rep:2},
  /* gospel: twelve to the bar, an organ and a choir, the piano's chords and claps on two and four */
  gospel:{bpb:4,sub:3,rh:'gospel',yp:1,tags:{gospel:3},lead:firsts(['choir','organ','piano','sax','trumpet','brass','strings','epiano','guitar','horns','flute'],ALL_LEAD),
    bass:firsts(['bassgtr','organ','piano','epiano','strings'],ALL_BASS),acc:{organ:'pad',piano:'block',epiano:'block',choir:'pad',brass:'stab',horns:'stab',trumpet:'stab',sax:'counter',strings:'pad',guitar:'stab',flute:'counter',synpad:'pad'},
    bp:'classic',dr:'gospel',kt:'gospel',intro:'chord',pick:.6,peak:1,lift:.7},
  /* chiptune: square waves, arpeggios too quick to be chords and a bass bouncing its octave */
  chiptune:{bpb:4,sub:2,rh:'chip',yp:1,tags:{chip:3},lead:firsts(['chip','synth','epiano','marimba','steeldr','glock','flute','piano','trumpet','sax','strings','brass'],ALL_LEAD),
    bass:firsts(['bassgtr','chip','synth','synpad','epiano','piano'],ALL_BASS),acc:{synth:'arp',chip:'arp',synpad:'pad',epiano:'arp',piano:'arp',marimba:'arp',steeldr:'arp',glock:'dbl',strings:'pad',guitar:'power',organ:'pad'},
    bp:'octave',dr:'chip',kt:'chip',intro:'riff',introI:['chip','synth','trumpet','brass'],pick:.4,peak:1,lift:.8,arpT:2,rep:2},
  /* film epic: the strings' ostinato, horns and choir, taiko and timpani, a slow climb to the last chorus */
  epic:{bpb:4,sub:2,rh:'epic',yp:1,tags:{epic:3},lead:firsts(['horns','brass','strings','choir','trumpet','flute','piano','organ','synth','sax','guitar','epiano'],ALL_LEAD),
    bass:firsts(['bassgtr','strings','synpad','organ','piano','brass','horns','synth'],ALL_BASS),acc:{strings:'pulse',brass:'pad',horns:'pad',choir:'pad',piano:'arp',synpad:'pad',organ:'pad',harp:'arp',flute:'counter',synth:'arp',guitar:'power',epiano:'arp',trumpet:'stab'},
    bp:'drive',dr:'epic',kt:'epic',intro:'swell',pick:.3,peak:1,lift:.6,int4:1},
  /* space ambient: slow and wide, pads and bells, nothing hurried and no drums until the very end */
  space:{bpb:4,sub:2,rh:'space',yp:1,tags:{space:3},lead:firsts(['synth','epiano','bells','glock','flute','panflute','choir','strings','koto','harp','piano','marimba','steeldr'],ALL_LEAD),
    bass:firsts(['bassgtr','synpad','synth','organ','strings','piano','epiano'],ALL_BASS),acc:{synpad:'pad',synth:'arp',epiano:'arp',bells:'peal',glock:'peal',choir:'pad',strings:'pad',organ:'pad',harp:'arp',piano:'arp',koto:'arp',marimba:'arp',steeldr:'arp',flute:'counter',panflute:'counter'},
    bp:'sust',dr:'none',kt:'space',intro:'swell',pick:.15,peak:0,lift:.2,arpT:6}
});
/* Music hall (14 December 2026), added after them all so nothing moves: a cornet's tune over the upright piano's oom-pah
   and a bass on one and three, brass on the off-beats, a flute's obbligato where a clarinet would play, a light kit with
   a woodblock, and the street singing along in the refrains. ob: an oom-pah's bass on both strong beats of the bar, the
   root and then the fifth below (without it, on the bar's first beat alone); sing: who joins the tune in every refrain
   (C and R), not only in the last */
Object.assign(ST,{
  musichall:{bpb:4,sub:2,rh:'musichall',yp:1,tags:{musichall:3},lead:firsts(['trumpet','brass','flute','choir','sax','strings','accord','piano','banjo','horns','epiano','organ'],ALL_LEAD),
    bass:firsts(['bassgtr','piano','brass','strings','accord','organ'],ALL_BASS),acc:{piano:'oompah',accord:'oompah',banjo:'oompah',mandolin:'oompah',harpsi:'oompah',epiano:'oompah',
      brass:'stab',horns:'stab',trumpet:'stab',flute:'counter',sax:'counter',panflute:'counter',strings:'pad',organ:'pad',choir:'pad',harp:'arp',marimba:'arp',glock:'dbl',bells:'peal'},
    bp:'march',ob:1,sing:['choir','brass','trumpet','accord','horns'],dr:'musichall',kt:'musichall',intro:'vamp',pick:.7,peak:0,lift:.5}
});
/* Skald's Hall (23 December 2026), after it for the same reason: the lyre (the harp) carries the tune and strums under
   it, low voices hold the drone and the drum falls once or twice a bar. mode: as Medieval, a major IV and a plain v in a
   minor key */
Object.assign(ST,{
  skald:{bpb:4,sub:2,rh:'skald',yp:1,tags:{skald:3},lead:firsts(['harp','koto','mandolin','sitar','flute','panflute','strings','horns','choir','pipes','piano','organ'],ALL_LEAD),
    bass:firsts(['bassgtr','choir','strings','organ','horns','brass','piano','harp'],ALL_BASS),acc:{harp:'arp',koto:'arp',mandolin:'arp',piano:'arp',sitar:'drone',choir:'drone',strings:'drone',organ:'drone',horns:'drone',brass:'drone',
      pipes:'drone',synpad:'drone',accord:'drone',flute:'counter',panflute:'counter',epiano:'arp',guitar:'power',bells:'peal',glock:'peal'},
    bp:'drone',dr:'skald',kt:'skald',intro:'drone',pick:.2,peak:-1,lift:0,mode:1}
});
/* Roller Rink (24 December 2026), after it for the same reason: high strings lead, the bass jumps in octaves, a guitar
   or a piano plays short chords off the beat (sk) and the kit keeps four to the floor */
Object.assign(ST,{
  rink:{bpb:4,sub:2,rh:'rink',yp:1,tags:{rink:3},lead:firsts(['strings','synth','flute','brass','trumpet','sax','choir','guitar','epiano','piano','horns','synpad'],ALL_LEAD),
    bass:firsts(['bassgtr','synth','synpad','epiano','piano','strings'],ALL_BASS),acc:{epiano:'comp',piano:'comp',guitar:'comp',mandolin:'comp',banjo:'comp',brass:'stab',horns:'stab',trumpet:'stab',strings:'pad',synpad:'pad',organ:'pad',choir:'pad',
      synth:'arp',harp:'arp',marimba:'arp',steeldr:'arp',flute:'counter',sax:'counter',panflute:'counter',glock:'dbl',bells:'peal'},
    bp:'octave',sk:[3,9,18,27,33,42],dr:'rink',kt:'rink',intro:'vamp',pick:.6,peak:1,lift:.6}
});
/* Danse Macabre (25 December 2026), after it for the same reason: the fiddle leads, a plucked harp and a mandolin mark the
   two light beats, the bass plays the heavy one, and the bell tolls the keynote (toll: the kit's, so the bell comes with the
   bones) through the intro, at the head of each part and three times at the end */
Object.assign(ST,{
  macabre:{bpb:3,sub:2,rh:'macabre',yp:1,tags:{macabre:3},lead:firsts(['strings','accord','flute','panflute','sitar','mandolin','harpsi','organ','choir','piano','marimba'],ALL_LEAD),
    bass:firsts(['bassgtr','strings','organ','piano','brass','harp'],ALL_BASS),acc:{harp:'oompah',mandolin:'oompah',banjo:'oompah',guitar:'oompah',piano:'oompah',harpsi:'oompah',accord:'oompah',brass:'stab',horns:'stab',trumpet:'stab',strings:'pad',organ:'pad',choir:'pad',synpad:'pad',
      marimba:'arp',koto:'arp',flute:'counter',panflute:'counter',sax:'counter',pipes:'drone',sitar:'drone',glock:'dbl',bells:'peal'},
    bp:'waltz',dr:'macabre',kt:'macabre',intro:'vamp',pick:.7,peak:1,lift:.4,toll:1}
});
/* Summer Festival (28 December 2026), after it for the same reason: the flute leads, the lute strums the skip and the long
   zither runs under it, over the great drums. pent: the tune leaves out the fourth and the seventh of its scale */
Object.assign(ST,{
  matsuri:{bpb:4,sub:2,rh:'matsuri',yp:1,pent:1,tags:{matsuri:3},lead:firsts(['flute','panflute','banjo','koto','mandolin','pipes','strings','harp','choir','accord','marimba'],ALL_LEAD),
    bass:firsts(['bassgtr','harp','piano','strings','organ'],ALL_BASS),acc:{banjo:'comp',guitar:'comp',mandolin:'comp',piano:'comp',epiano:'comp',accord:'comp',koto:'arp',harp:'arp',marimba:'arp',harpsi:'arp',steeldr:'arp',flute:'counter',panflute:'counter',sax:'counter',strings:'pad',organ:'pad',choir:'pad',synpad:'pad',
      brass:'stab',horns:'stab',trumpet:'stab',pipes:'drone',sitar:'drone',glock:'dbl',bells:'peal'},
    bp:'folk',sk:[0,12,21,24,36,45],dr:'matsuri',kt:'matsuri',intro:'vamp',pick:.5,peak:1,lift:.3,rep:2}
});
/* Table Music (29 December 2026), after it for the same reason. glass: whoever has the tune, the kit rings it with them on
   tuned glasses (keys 96 to 127), so the glasses come with the pot and the castanets */
Object.assign(ST,{
  tablemusic:{bpb:3,sub:2,rh:'tablemusic',yp:1,tags:{tablemusic:3},lead:firsts(['harp','marimba','mandolin','flute','strings','accord','harpsi','piano','koto','banjo','panflute','guitar'],ALL_LEAD),
    bass:firsts(['bassgtr','strings','piano','organ','brass','harp'],ALL_BASS),acc:{strings:'oompah',accord:'oompah',mandolin:'oompah',banjo:'oompah',guitar:'oompah',piano:'oompah',harpsi:'oompah',harp:'oompah',brass:'stab',horns:'stab',trumpet:'stab',organ:'pad',choir:'pad',synpad:'pad',
      marimba:'arp',koto:'arp',steeldr:'arp',flute:'counter',panflute:'counter',sax:'counter',pipes:'drone',sitar:'drone',glock:'dbl',bells:'peal'},
    bp:'waltz',dr:'tablemusic',kt:'tablemusic',intro:'vamp',pick:.6,peak:0,lift:.5,glass:1}
});
/* Midnight Galop (9 January 2027), after it for the same reason. hurry: the plucked chords fall between the beats, a bass note
   on each; box: the kit doubles the tune on a musical box (keys 1 to 32); twelve: the tower clock, whose last stroke is the
   last chord's. The box, the hooves and the clock are the kit's, so they come and go with it */
Object.assign(ST,{
  galop:{bpb:4,sub:2,rh:'galop',dens:1.7,yp:1,tags:{galop:3},lead:firsts(['harp','harpsi','marimba','flute','mandolin','piano','strings','koto','accord','panflute','banjo','guitar'],ALL_LEAD),
    bass:firsts(['bassgtr','strings','piano','organ','brass','harp'],ALL_BASS),acc:{strings:'oompah',accord:'oompah',mandolin:'oompah',banjo:'oompah',guitar:'oompah',piano:'oompah',harpsi:'oompah',harp:'oompah',brass:'stab',horns:'stab',trumpet:'stab',organ:'pad',choir:'pad',synpad:'pad',
      marimba:'arp',koto:'arp',steeldr:'arp',flute:'counter',panflute:'counter',sax:'counter',pipes:'drone',sitar:'drone',glock:'dbl',bells:'peal'},
    bp:'march',dr:'galop',kt:'galop',intro:'vamp',pick:.7,peak:1,lift:.5,hurry:1,box:1,twelve:1}
});
/* a time signature set over a style (ts): its beats and how they divide, the rhythms of its bars, where a bar's second
   chord comes (half), its strong beats (str), the claps' beats (cl) and the drums' and the kit's patterns. The style keeps
   everything else: its chords, instruments, intro and how much the drums play */
const MT={
  '6/8':{bpb:2,sub:3,rh:'m68',half:12,str:[0,12],cl:[12],dens:.5,
    dr:{g1:{B:'x.. ...',S:'... o..'},g2:{B:'x.. ..o',S:'... x..'},f:{B:'x.. ...',S:'x.x rrr'}},
    kit:{g1:{B:'x.. ...',S:'... x..',H:'x.x x.x'},g2:{B:'x.. ..x',S:'... x..',H:'xxx xxx'},f:{B:'x.. ...',S:'..x xxx'}}},
  '5/4':{bpb:5,sub:2,rh:'m54',half:36,str:[0,36],cl:[12,48],dens:1.25,
    dr:{g1:{B:'x... .... .... x... ....',S:'.... .... x... .... x...'},g2:{B:'x... ..x. .... x... ....',S:'.... x... x.o. .... x.oo'},f:{B:'x... .... .... x... ....',S:'x.oo x.o. rrrr x... rrrr'}},
    kit:{g1:{B:'x... .... .... x... ....',S:'.... .... x... .... x...',H:'x.x. x.x. x.x. x.x. x.x.'},g2:{B:'x... ..x. .... x... ..x.',S:'.... .... x... .... x...',H:'xoxo xoxo xoxo xoxo xoxo'},f:{B:'x... .... .... x... ....',S:'.... .... x.x. xoxo xxxx'}}},
  '7/8':{bpb:3.5,sub:2,rh:'m78',half:24,str:[0,24],cl:[12,36],dens:.875,
    dr:{g1:{B:'x... .... x.....',S:'.... x... ......'},g2:{B:'x... .... x.....',S:'.... x... ...x..'},f:{B:'x... .... x.....',S:'x.x. x.x. rrrrrr'}},
    kit:{g1:{B:'x... .... x.....',S:'.... x... ...x..',H:'x.x. x.x. x.x.x.'},g2:{B:'x..x .... x..x..',S:'.... x... ...x..',H:'xoxo xoxo xoxoxo'},f:{B:'x... .... x.....',S:'.... x... xxxxxx'}}}
};
/* the style as a time signature has it: a copy, so the style itself never changes */
function metred(S,ts){const M=MT[ts];if(!M)return S;return Object.assign({},S,{bpb:M.bpb,sub:M.sub,rh:M.rh,half:M.half,str:M.str,cl:M.cl,dens:M.dens,mt:M});}
/* each mood: how high the tune climbs, how smooth it moves, how loud and full it is, how it ends, how much it slows */
const MO={
  triumphant:{peak:7,wS:1,leap:.3,vel:.9,int:.1,loud:1,dens:.4,rit:.25,tags:{basic:1.3,royal:1.2,heroic:1.3,march:1.2,melancholic:.3,mysterious:.3}},
  peaceful:{peak:4,wS:1.5,leap:.1,vel:.62,int:-.15,loud:0,dens:-.6,rit:.35,tags:{plagal:2,folk:1.4,basic:1.2,heroic:.5,melancholic:.6,mysterious:.4}},
  solemn:{peak:4,wS:1.6,leap:.1,vel:.66,int:-.1,loud:0,dens:-.8,rit:.4,tags:{solemn:2.5,plagal:1.8,royal:1.3,chorale:1.5,modern:.6}},
  patriotic:{peak:6,wS:1.1,leap:.25,vel:.86,int:.05,loud:1,dens:.3,rit:.25,tags:{march:1.6,basic:1.4,royal:1.1,mysterious:.3}},
  imperial:{peak:7,wS:1.2,leap:.2,vel:.9,int:.1,loud:1,dens:-.2,rit:.4,tags:{royal:1.8,orch:1.5,heroic:1.3,mysterious:.5}},
  melancholic:{peak:5,wS:1.4,leap:.15,vel:.6,int:-.15,loud:0,dens:-.3,rit:.45,tags:{melancholic:3,solemn:1.6,modern:1.2,basic:.7}},
  heroic:{peak:8,wS:.8,leap:.45,vel:.92,int:.1,loud:1,dens:.2,rit:.3,tags:{heroic:2.6,modern:1.3,modal:1.2,orch:1.2}},
  mysterious:{peak:5,wS:1.2,leap:.25,vel:.55,int:-.2,loud:0,dens:-.4,rit:.4,tags:{mysterious:3,modal:2,melancholic:1.5,basic:.5}},
  energetic:{peak:7,wS:.9,leap:.35,vel:.95,int:.15,loud:1,dens:.5,rit:.15,tags:{pop:1.8,rock:1.8,heroic:1.4,modern:1.3,march:1.2,basic:1.1,melancholic:.3,solemn:.3,mysterious:.5}},
  dark:{peak:5,wS:1.1,leap:.3,vel:.8,int:0,loud:0,dens:0,rit:.3,tags:{cyber:2.2,mysterious:2.2,melancholic:1.8,modal:1.6,solemn:1.2,basic:.4,royal:.5}},
  /* the third edition's five */
  playful:{peak:6,wS:.9,leap:.4,vel:.8,int:0,loud:0,dens:.4,rit:.15,tags:{folk:1.6,pop:1.6,basic:1.4,march:1.2,classic:1.1,solemn:.3,melancholic:.4,mysterious:.5}},
  hopeful:{peak:7,wS:1.1,leap:.25,vel:.82,int:0,loud:0,dens:0,rit:.3,tags:{modern:1.6,pop:1.4,basic:1.3,plagal:1.3,heroic:1.2,classic:1.1,melancholic:.5,mysterious:.4}},
  nostalgic:{peak:5,wS:1.4,leap:.2,vel:.65,int:-.1,loud:0,dens:-.3,rit:.45,tags:{melancholic:1.7,plagal:1.5,folk:1.4,classic:1.3,solemn:1.1,heroic:.5}},
  defiant:{peak:8,wS:.85,leap:.45,vel:.95,int:.15,loud:1,dens:.3,rit:.2,tags:{heroic:2.2,rock:2,modal:1.6,march:1.4,cyber:1.3,plagal:.4,mysterious:.6}},
  romantic:{peak:6,wS:1.3,leap:.3,vel:.7,int:-.05,loud:0,dens:-.2,rit:.45,tags:{classic:1.6,melancholic:1.3,plagal:1.2,modern:1.1,march:.4,rock:.5}}
};

/* where each instrument plays: the melody's range, the harmony's range and the bass's range (MIDI notes) */
const RANGE={
  brass:{lead:[58,84],pad:[48,70],bass:[33,50]},strings:{lead:[60,93],pad:[50,74],bass:[31,50]},piano:{lead:[60,88],pad:[50,76],bass:[33,52]},
  organ:{lead:[57,84],pad:[48,72],bass:[28,45]},flute:{lead:[65,98],pad:[64,86],bass:[60,72]},harp:{lead:[57,88],pad:[43,84],bass:[36,52]},
  choir:{lead:[57,79],pad:[48,70],bass:[40,55]},horns:{lead:[50,77],pad:[45,67],bass:[38,52]},bells:{lead:[62,86],pad:[60,84],bass:[55,67]},
  glock:{lead:[79,105],pad:[79,100],bass:[79,90]},
  guitar:{lead:[52,84],pad:[40,64],bass:[40,52]},bassgtr:{lead:[40,67],pad:[40,60],bass:[28,48]},synth:{lead:[60,91],pad:[52,79],bass:[28,48]},
  synpad:{lead:[55,84],pad:[48,76],bass:[33,50]},epiano:{lead:[57,86],pad:[52,76],bass:[36,52]},pipes:{lead:[62,84],pad:[45,57],bass:[45,57]},
  accord:{lead:[60,88],pad:[52,72],bass:[36,52]},
  /* the third edition's (a range starting above 55 keeps an instrument out of the bass) */
  trumpet:{lead:[60,86],pad:[55,76],bass:[58,70]},sax:{lead:[52,80],pad:[50,72],bass:[40,55]},harpsi:{lead:[55,89],pad:[48,79],bass:[36,55]},
  marimba:{lead:[55,88],pad:[48,79],bass:[36,55]},steeldr:{lead:[60,84],pad:[55,79],bass:[58,70]},banjo:{lead:[55,84],pad:[50,74],bass:[58,70]},
  mandolin:{lead:[55,88],pad:[55,79],bass:[58,70]},sitar:{lead:[50,79],pad:[48,67],bass:[58,70]},koto:{lead:[55,86],pad:[48,79],bass:[58,70]},
  panflute:{lead:[62,93],pad:[60,84],bass:[60,72]},chip:{lead:[60,91],pad:[52,79],bass:[28,48]}
};
const ROLE_VEL={lead:.92,counter:.62,dbl:.58,pad:.5,stab:.56,block:.5,pulse:.46,arp:.5,alberti:.46,oompah:.55,drone:.42,bass:.72,peal:.6,fan:.8,power:.56,comp:.5};
/* the least intensity (0 to 1) at which each part joins in: a verse starts thin and the last chorus is full */
const ROLE_MIN={pad:.35,stab:.3,block:.3,pulse:.5,arp:.2,alberti:.2,oompah:0,drone:0,counter:.68,dbl:.88,peal:.85,bass:0,power:.2,comp:0};
const ART={lead:0,pad:1,drone:1,counter:1,dbl:0,stab:2,block:2,pulse:2,arp:3,alberti:3,oompah:2,bass:1,peal:3,fan:2,power:2,comp:2};

/* the drums, in sixteenths (in 12/8 eighths): x accented, o plain, - a ghost, r a roll (two strokes); lanes B bass drum,
   S snare, T tabor, F frame drum. g1 the quiet groove, g2 the full one, f the fill that ends a phrase */
const DRUM_K={B:35,S:38,T:45,F:41,C:49,R:37,H:42,O:46,K:39,U:50,W:76,G:81,N:80,P:47,X:75,Y:52,V:77,Z:78};
const DR={
  march:{g1:{S:'x.-- o.-. o.-- o.-.',B:'x... .... o... ....'},g2:{S:'x.oo x.o. x.oo xooo',B:'x... o... x... o...'},f:{S:'x.oo x.o. rrrr x...',B:'x... .... x... ....'},cr:1,min:0},
  rev:{g1:{S:'.... x... .... x...',B:'x... .... x... ....'},g2:{S:'o.o. x.o. o.o. x.oo',B:'x... x... x... x...'},f:{S:'x.x. x.x. rrrr rrrr',B:'x... x... x... x...'},cr:1,min:0},
  royal:{g1:{B:'o... .... .... ....'},g2:{B:'x... .... o... ....'},f:{S:'rrrr rrrr rrrr x...',B:'.... .... .... x...'},cr:1,min:.5},
  orch:{g1:null,g2:{B:'x... .... .... ....'},f:{S:'.... .... rrrr rrrr'},cr:1,min:.6},
  classic:{g1:null,g2:{B:'o... .... o... ....'},f:{B:'x... .... x... ....'},cr:0,min:.7},
  modern:{g1:{B:'x... .... .... ....'},g2:{B:'x... ..o. ..o. ....',S:'.... x... .... x...'},f:{S:'.... .... o.o. rrrr',B:'x... ..o. ..o. o.o.'},cr:1,min:.4},
  fanfare:{g1:{S:'x.-- o.-- o.-- o.--',B:'x... .... .... ....'},g2:{S:'x.oo x.oo x.oo xooo',B:'x... .... x... ....'},f:{S:'rrrr rrrr rrrr x...',B:'x... .... .... x...'},cr:1,min:.3},
  waltz:{g1:{B:'x... .... ....'},g2:{B:'x... .... ....',S:'.... o... o...'},f:{B:'x... .... ....',S:'.... rrrr x...'},cr:0,min:.4},
  tabor:{g1:{T:'x... o.o. ....'},g2:{T:'x... o.o. x.o.'},f:{T:'x.o. x.o. xxx.'},cr:0,min:0},
  folk:{g1:{F:'x.. ... o.. ...'},g2:{F:'x.o x.. o.o x..'},f:{F:'x.o x.o x.o xxx'},cr:0,min:.25},
  none:{g1:null,g2:{B:'o... .... .... ....'},f:null,cr:0,min:.95},
  rock:{g1:{B:'x... ..x. x... ....',S:'.... x... .... x...'},g2:{B:'x... ..x. x.x. ....',S:'.... x... .... x.oo'},f:{B:'x... .... x... ....',S:'.... x... xoxo rrrr'},cr:1,min:0},
  pop:{g1:{B:'x... .... x.x. ....'},g2:{B:'x... ..x. x.x. ....',S:'.... x... .... x...'},f:{B:'x... .... x... ....',S:'.... x... x.x. rrrr'},cr:1,min:.2},
  cyber:{g1:{B:'x... x... x... x...'},g2:{B:'x... x... x... x...',S:'.... x... .... x...'},f:{B:'x... x... x... x...',S:'.... x... rrrr rrrr'},cr:1,min:.2},
  shanty:{g1:{B:'x.. ... x.. ...'},g2:{B:'x.. ... x.. ...',F:'... x.. ... x..'},f:{B:'x.. ... x.. ...',F:'... x.x x.x xxx'},cr:0,min:.2},
  swing:{g1:{S:'... x.. ... x..'},g2:{B:'x.. ... x.. ...',S:'... x.o ... x.o'},f:{B:'x.. ... x.. ...',S:'... x.x x.x xxx'},cr:1,min:.3},
  tango:{g1:{B:'x... .... x... ....'},g2:{B:'x..x ..x. x... ....',S:'.... .... .... x...'},f:{B:'x..x ..x. x... ....',S:'.... x... x.x. rrrr'},cr:0,min:.3},
  /* the third edition's: a surdo on two, the one drop, a bodhrán, gospel's backbeat, an 8-bit beat, the epic's war drums */
  samba:{g1:{B:'.... x... .... x...',S:'o.oo o.oo o.oo o.oo'},g2:{B:'.... x... .... x...',S:'x.ox o.ox x.ox o.ox'},f:{B:'x... x... x... x...',S:'x.ox o.ox rrrr x...'},cr:0,min:.25},
  reggae:{g1:{B:'.... .... x... ....',S:'.... .... x... ....'},g2:{B:'.... .... x... ....',S:'.... .... x... ..o.'},f:{B:'.... .... x... ....',S:'.... .... x.o. rrrr'},cr:0,min:.2},
  bodhran:{g1:{F:'x... ..o. x... ..o.'},g2:{F:'x.o. x.oo x.o. x.oo'},f:{F:'x.o. x.o. xoxo xxxx'},cr:0,min:.2},
  gospel:{g1:{B:'x.. ... x.. ...',S:'... x.. ... x..'},g2:{B:'x.. ..x x.. ...',S:'... x.. ... x..'},f:{B:'x.. ... x.. ...',S:'... x.x x.x xxx'},cr:1,min:.35},
  chip:{g1:{B:'x... .... x... ....',S:'.... x... .... x...'},g2:{B:'x... ..x. x... ..x.',S:'.... x... .... x.x.'},f:{B:'x... .... x... ....',S:'x.x. x.x. xxxx xxxx'},cr:0,min:.2},
  epic:{g1:{B:'x... .... .... ....'},g2:{B:'x... ..x. x... ....',S:'.... x... .... x...'},f:{B:'x.x. x.x. x.x. x.x.',S:'.... .... rrrr rrrr'},cr:1,min:.35},
  /* Music hall's: the bass drum on one and three, a light snare on two and four, a roll into the next line */
  musichall:{g1:{B:'x... .... o... ....',S:'.... -... .... -...'},g2:{B:'x... .... x... ....',S:'.... o... .... o.-.'},f:{B:'x... .... x... ....',S:'.... o.o. rrrr x...'},cr:1,min:.3},
  /* Skald's Hall's: one deep stroke a bar, then a second with its echo, and three knocks to call the next verse */
  skald:{g1:{B:'x... .... .... ....'},g2:{B:'x... .... x.o. ....'},f:{B:'x... .... x... ....',T:'.... .... .... x.xx'},cr:0,min:0},
  /* Roller Rink's: the bass drum on every beat, the snare on two and four */
  rink:{g1:{B:'x... x... x... x...'},g2:{B:'x... x... x... x...',S:'.... x... .... x...'},f:{B:'x... x... x... x...',S:'.... x... x.x. rrrr'},cr:1,min:0},
  /* Danse Macabre's: the hand drum, heavy on one and light on the way to the next */
  macabre:{g1:{F:'x... .... o...'},g2:{F:'x... o.o. o.o.'},f:{F:'x... x.x. xxxx'},cr:0,min:0},
  /* Summer Festival's: the bass drum walks, the frame drum answers with the skip */
  matsuri:{g1:{B:'x... .... x... ....'},g2:{B:'x... .... x... ....',F:'.... x..o .... x..o'},f:{B:'x... x... x... x...',F:'.... x..o x..o xxxx'},cr:0,min:0},
  /* Table Music's: one on the bass drum, two and three on the tabletop */
  tablemusic:{g1:{F:'x... .... ....'},g2:{F:'x... o... o...'},f:{F:'x... x... x.x.'},cr:0,min:0},
  /* Midnight Galop's: four light feet to a bar, and a scramble up the steps */
  galop:{g1:{F:'x... o... x... o...'},g2:{F:'x.oo o.oo x.oo o.oo'},f:{F:'x.oo x.oo x.x. xxxx'},cr:0,min:0}
};
/* the drum kit, a style's own groove (ST[..].kt): B kick, S snare, K clap, H closed hi-hat, O open hi-hat, T and U toms,
   R a light snare (a brush's tap) and W a woodblock (Music hall's) */
const KIT={
  rock:{g1:{B:'x... ..x. x... ....',S:'.... x... .... x...',H:'x.o. x.o. x.o. x.o.'},g2:{B:'x... ..x. x.x. ..x.',S:'.... x... .... x...',O:'x.o. x.o. x.o. x.o.'},f:{B:'x... .... x... ....',S:'.... x... xoxo ....',U:'.... .... .... xx..',T:'.... .... .... ..xx'},cr:1,min:0},
  pop:{g1:{B:'x... .... x.x. ....',K:'.... x... .... x...',H:'..x. ..x. ..x. ..x.'},g2:{B:'x... ..x. x.x. ....',S:'.... x... .... x...',K:'.... x... .... x...',H:'xoxo xoxo xoxo xoxo'},f:{B:'x... .... x... ....',S:'.... x... x.x. xxxx',K:'.... x... .... ....'},cr:1,min:0},
  cyber:{g1:{B:'x... x... x... x...',H:'..x. ..x. ..x. ..x.'},g2:{B:'x... x... x... x...',S:'.... x... .... x...',H:'..x. ..x. ..x. ..x.',O:'.... .... .... ..o.'},f:{B:'x... x... x... x...',S:'x.o. x.o. xoxo xxxx'},cr:1,min:0},
  ballad:{g1:{B:'x... .... x... ....',H:'x.o. x.o. x.o. x.o.'},g2:{B:'x... ..x. x... ....',S:'.... x... .... x...',H:'x.o. x.o. x.o. x.o.'},f:{B:'x... .... x... ....',S:'.... x... .... xoxo',T:'.... .... xx.. ....'},cr:1,min:.3},
  march:{g1:{B:'x... .... x... ....',S:'.... x... .... x...',H:'x.x. x.x. x.x. x.x.'},g2:{B:'x... ..x. x... ..x.',S:'o.o. x.o. o.o. x.oo'},f:{B:'x... .... x... ....',S:'x.oo x.oo xxxx xxxx'},cr:1,min:0},
  waltz:{g1:{B:'x... .... ....',H:'.... x... x...'},g2:{B:'x... .... ....',S:'.... x... x...',H:'x.o. x.o. x.o.'},f:{B:'x... .... ....',S:'.... x.x. xxxx'},cr:0,min:.25},
  folk:{g1:{B:'x.. ... x.. ...',H:'x.x x.x x.x x.x'},g2:{B:'x.. ..x x.. ...',S:'... x.. ... x..',H:'x.x x.x x.x x.x'},f:{B:'x.. ... x.. ...',S:'... x.. x.x xxx'},cr:0,min:.2},
  swing:{g1:{B:'x.. ... x.. ...',H:'x.. x.x x.. x.x'},g2:{B:'x.. ... x.. ...',S:'... x.. ... x..',H:'x.. x.x x.. x.x'},f:{B:'x.. ... x.. ...',S:'..x ..x x.x xxx'},cr:1,min:.2},
  tango:{g1:{B:'x..x ..x. x... ....',H:'x.x. x.x. x.x. x.x.'},g2:{B:'x..x ..x. x..x ..x.',S:'.... x... .... x...',H:'x.x. x.x. x.x. x.x.'},f:{B:'x... .... x... ....',S:'.... x... x.x. xxxx'},cr:0,min:.2},
  samba:{g1:{B:'x... ..x. x... ..x.',H:'xoxo xoxo xoxo xoxo'},g2:{B:'x... ..x. x... ..x.',S:'..x. .x.. x..x .x..',H:'xoxo xoxo xoxo xoxo'},f:{B:'x... .... x... ....',S:'x.x. x.xx .x.x xxxx'},cr:1,min:0},
  reggae:{g1:{B:'.... .... x... ....',S:'.... .... x... ....',H:'x.x. x.x. x.x. x.x.'},g2:{B:'x... .... x... ....',S:'.... .... x... ....',H:'xox. xox. xox. xox.'},f:{B:'.... .... x... ....',S:'.... .... x.x. xxxx'},cr:0,min:0},
  reel:{g1:{B:'x... .... x... ....',H:'x.x. x.x. x.x. x.x.'},g2:{B:'x... ..x. x... ..x.',S:'.... x... .... x...',H:'xxxx xxxx xxxx xxxx'},f:{B:'x... .... x... ....',S:'.... x... xoxo xxxx'},cr:1,min:.25},
  gospel:{g1:{B:'x.. ... x.. ...',S:'... x.. ... x..',H:'x.x x.x x.x x.x'},g2:{B:'x.. ..x x.. ..x',S:'... x.. ... x..',K:'... x.. ... x..',H:'x.x x.x x.x x.x'},f:{B:'x.. ... x.. ...',S:'... x.. x.x xxx'},cr:1,min:.2},
  chip:{g1:{B:'x... .... x... ....',S:'.... x... .... x...',H:'x.x. x.x. x.x. x.x.'},g2:{B:'x... ..x. x.x. ....',S:'.... x... .... x...',H:'xxxx xxxx xxxx xxxx'},f:{B:'x... .... x... ....',S:'.... x... xxxx xxxx'},cr:1,min:0},
  epic:{g1:{B:'x... .... x... ....',T:'.... .... .... ..x.'},g2:{B:'x... ..x. x... ....',S:'.... x... .... x...',T:'.... .... ..x. x...'},f:{B:'x... .... x... ....',T:'xx.. xx.. .... ....',U:'.... .... xxxx xx..'},cr:1,min:.3},
  space:{g1:{H:'..x. ..x. ..x. ..x.'},g2:{B:'x... .... .... ....',H:'..x. ..x. ..x. ..x.'},f:{B:'x... .... x... ....',S:'.... .... .... x...'},cr:1,min:.5},
  /* Music hall's: the kick's oom on one and three, a brush's tap and then the snare on two and four, the woodblock's
     clip-clop on the off-beats, and a knock-knock to end each line */
  musichall:{g1:{B:'x... .... x... ....',R:'.... x... .... x...',H:'x.x. x.x. x.x. x.x.'},g2:{B:'x... .... x... ....',S:'.... x... .... x...',H:'x... x... x... x...',W:'..x. ..x. ..x. ..x.'},
    f:{B:'x... .... x... ....',S:'.... x... x.x. x...',W:'.... .... .... ..xx'},cr:1,min:.2},
  /* Skald's Hall's: the kick and the low tom as one skin drum, no snare and no cymbal */
  skald:{g1:{B:'x... .... .... ....'},g2:{B:'x... .... x... ....',T:'.... .... ..x. ....'},f:{B:'x... .... x... ....',T:'.... .... .... x.xx'},cr:0,min:0},
  /* Roller Rink's: a kick on every beat and the open hat between them, then the snare on two and four, sixteenths on the
     closed hat, and toms down the kit to come round */
  rink:{g1:{B:'x... x... x... x...',O:'..x. ..x. ..x. ..x.'},g2:{B:'x... x... x... x...',S:'.... x... .... x...',H:'xo.o xo.o xo.o xo.o',O:'..x. ..x. ..x. ..x.'},f:{B:'x... x... x... x...',S:'.... x... .... ....',O:'..x. ..x. .... ....',U:'.... .... xxxx ....',T:'.... .... .... xxxx'},cr:1,min:0},
  /* Danse Macabre's: a hand drum (T, U) under the bones (W), which rattle to end each phrase */
  macabre:{g1:{B:'o... .... ....',T:'x... .... ....',W:'.... x... x...'},g2:{T:'x... .... o...',W:'..x. x.xx x.x.'},f:{T:'x... x... ....',U:'.... .... x.x.',W:'x.xx xxxx x...'},cr:0,min:0},
  /* Summer Festival's: the hand bell rings open on the step (G) and is stopped with a finger for the skip (N), sticks on the
     drum's wooden edge between (W) */
  matsuri:{g1:{G:'x... .... x... ....',N:'.... o..o .... o..o'},g2:{B:'x... .... ..x. ....',G:'x... .... x... ....',N:'.... o..o .... o..o',W:'..o. ..o. ..o. ..o.'},f:{B:'x... x... x... ....',G:'x... x... x... ....',N:'...o ...o .... oooo',W:'.... .... .... x.xx'},cr:0,min:0,fin:'G'},
  /* Table Music's: the copper pot on one (P), the lobster on two and three (X), who cannot let a phrase end without a rattle;
     the good tray (Y) for each chorus and for the last bar */
  tablemusic:{g1:{P:'x... .... ....',X:'.... x... x...'},g2:{P:'x... .... ..o.',X:'.... x.oo x.o.'},f:{P:'x... x... ....',X:'..oo x.oo xoxo'},cr:1,crk:'Y',min:0,fin:'Y'},
  /* Midnight Galop's: two pairs of hooves, the near ones on one and three (V), the off ones on two and four (Z), a trot that
     becomes a gallop, and one late hoof after the clock */
  galop:{g1:{V:'x... .... x... ....',Z:'.... x... .... x...'},g2:{B:'x... .... x... ....',V:'x.oo .... x.oo ....',Z:'.... x.oo .... x.oo'},f:{B:'x... .... x... ....',V:'x.oo .... x.x. xx..',Z:'.... x.oo .x.x ..xx'},cr:0,min:0,fin:'V'}
};

/* ── the composer, version 1 ── */
function compose1(c){
  const S=c.ts?metred(ST[c.st],c.ts):ST[c.st],M=MO[c.mo],sc=c.sc,bpb=S.bpb,barT=bpb*TPB,RHS=RH[S.rh];
  const Rf=rng(c.s,'form:'+c.st+':'+c.mo),Rp=rng(c.s,'prog:'+c.st+':'+c.mo+':'+sc),Rm=rng(c.s,'mel:'+c.st+':'+c.mo),Ra=rng(c.s,'acc:'+c.st+':'+c.mo);
  const T=c.k<=6?60+c.k:48+c.k; /* the tonic the melody sits on */
  const spb=60/c.bpm,barS=bpb*spb,rit=M.rit*(S.int4?1.15:1),FERM=1.5;

  /* how many bars: the anthem lasts about the chosen time, counting the slowing and the held last chord */
  let N=4,bd=1e9;
  for(let n=4;n<=160;n++){const tot=(n-1)*barS+barS*rit/2+barS*(1+rit)*FERM+.8;if(Math.abs(tot-c.du)<bd){bd=Math.abs(tot-c.du);N=n;}}

  /* the form: an intro, phrases of four bars (A asks, C answers, B departs, R returns at the top), a coda */
  let intro=N<6?0:N<9?1:N<28?2:(S.int4?4:2);
  if(N-intro<4)intro=Math.max(0,N-4);
  let rem=N-intro,q=Math.floor(rem/4),coda=rem%4;
  const roles0=q===1?['C']:q===2?['A','C']:q===3?['A','B','R']:(()=>{const o=[];let left=q;while(left>=4){o.push('A','C','B','R');left-=4;}
    if(left===1)o.push('R');else if(left===2)o.push('B','R');else if(left===3)o.push('A','B','R');return o;})();
  /* the player's own order of the parts (fm), as many as the length holds: the anthem is then as long as its parts. Every
     part is composed whatever the order, so a part moved or left out takes its tune with it: only its last bar, which
     leads into what follows, and now and then its octave fit the new neighbours */
  const FM=c.fm&&c.fm.length?c.fm:null,roles=FM?FM.slice(0,q):roles0;
  if(FM)N=intro+4*roles.length+coda;
  const verseOf=[];{let v=0;roles.forEach((r,i)=>{if(r==='A'&&i>0)v++;verseOf.push(v);});}
  const lastV=verseOf.length?verseOf[verseOf.length-1]:0;
  /* a long anthem may lift its last chorus a step up */
  let liftAt=-1,lift=0;
  if((FM?roles.length:q)>=6&&Rf()<S.lift){liftAt=roles.lastIndexOf('R');lift=Rf()<.6?2:1;}

  /* the chords */
  const tagW=(tags,tb)=>{let w=0;for(const t of tags.split(' '))if(tb[t]!=null)w=Math.max(w,tb[t]);return w||.6;};
  const pk=(pool,extra)=>wpick(Rp,pool,e=>e[1]*tagW(e[2],S.tags)*tagW(e[2],M.tags)*(extra?extra(e):1));
  const sub=s=>{if(S.mode&&sc==='minor'){if(s==='IV')return 'IVd';if(s==='V'&&Rp()<.5)return 'v';}return s;};
  const bars=str=>str.split(' ').map(b=>b.split('.').map(sub));
  const XP=k=>S.yp?YPROG[c.st][k]:S.xp?PROG[k].concat(XPROG[k]):PROG[k];
  const pA=bars(pk(XP('A'))[0]),pC0=bars(pk(XP('C'))[0]),pB=bars(pk(XP('B'))[0]),pR=bars(pk(XP('R'))[0]);
  const HAR={A:pA,C:!FM&&q===1?pC0:[pA[0],pA[1],pC0[2],pC0[3]],B:pB,R:pR};
  const codaH=coda===0?[]:coda===1?[['I']]:coda===2?bars(pk(XP('E2'))[0]):bars(pk(XP('E3'))[0]);
  const introH=intro===0?[]:intro===1?[['I']]:intro===2?(Rf()<.6?[['I'],['V']]:[['I'],['IV','V']]):[['I'],['IV'],['I'],['V']];

  /* the rhythms: how many notes a bar suits this tempo and mood */
  const ideal=clamp((S.dens!=null?S.dens:bpb===3?.75:1)*(S.sub===3?7.2-(c.bpm-60)*.032:6.5-(c.bpm-60)*.035)+M.dens,1.6,8);
  const fast=c.bpm>136,slow=c.bpm<72;
  const rhw=str=>{const t=rhTicks(str,RHS.u),n=t.length,has16=t.some(x=>x%6!==0&&x!==4);
    return pexp(-((n-ideal)*(n-ideal))/5)*(fast&&has16?.35:1)*(slow&&n<=2?.5:1);};
  const rhPick=(kind,not)=>{const pool=RHS[kind].filter(x=>x!==not);return rhTicks(wpick(Rm,pool.length?pool:RHS[kind],rhw),RHS.u);};

  const strong=t=>{const b=mod(t,barT);return S.str?S.str.includes(b):bpb===3?b===0:b%(2*TPB)===0;};
  const peak=clamp(M.peak+S.peak,4,9),lo=-3,hi=9;
  const stepCost=d=>d===0?1.1:d===1?0:d===2?.35:d===3?1-M.leap:d===4?1.5-M.leap*1.5:d===5?2.3-M.leap*2:3.5;

  /* the five-note scale (pent): a fourth or a seventh goes to the neighbour that is in the chord, or down */
  const five=(g,c)=>{const k=mod(g,7);return k!==3&&k!==6?g:c&&c.g.has(mod(g+1,7))&&!c.g.has(k-1)?g+1:g-1;};
  /* one phrase of melody, in scale steps: bars [{ch:[{t,c}], rh:[ticks]}] */
  function melody(ph,o){
    const tot=ph.length*barT,notes=[];
    const chAt=t=>{const b=ph[Math.min(ph.length-1,Math.floor(t/barT))];let c=b.ch[0].c;for(const x of b.ch)if(x.t<=mod(t,barT))c=x.c;return c;};
    const snap=(g,c,dir)=>{if(c.g.has(mod(g,7)))return g;for(let k=1;k<4;k++){const a=g+(dir>=0?k:-k),b=g-(dir>=0?k:-k);if(a>=lo&&a<=hi&&c.g.has(mod(a,7)))return a;if(b>=lo&&b<=hi&&c.g.has(mod(b,7)))return b;}return g;};
    if(o.copy){for(const n of o.copy){if(n.t>=o.copyT)continue;const c=chAt(n.t),g=clamp(n.g+(o.shift||0),lo,hi);
      notes.push({t:n.t,d:n.d,g:(strong(n.t)||n.d>=2*TPB)?snap(g,c,o.shift||0):g});}}
    if(o.seq){for(const n of o.seq){const t=n.t+barT,c=chAt(t),g=clamp(n.g+o.seqBy,lo,hi);notes.push({t,d:n.d,g:(strong(t)||n.d>=2*TPB)?snap(g,c,o.seqBy):g});}}
    const from=notes.length?notes[notes.length-1].t+notes[notes.length-1].d:0;
    const ons=[];{let t=0;for(const b of ph){for(const d of b.rh){if(t>=from)ons.push({t,d});t+=d;}}}
    const pts=[[0,o.start],[tot*o.peakAt,o.peak],[tot,o.endT!=null?o.endT:o.end[0]]];
    if(notes.length)pts[0]=[from,notes[notes.length-1].g];
    const wig=o.wig==null?(Rm()<.5?1:-1):o.wig,ph0=Rm()*Math.PI*2;
    const tgt=t=>arc(t)+wig*.9*psin(ph0+2*Math.PI*t/barT);
    const arc=t=>{for(let i=1;i<pts.length;i++){if(t<=pts[i][0]){const a=pts[i-1],b=pts[i],f=b[0]>a[0]?(t-a[0])/(b[0]-a[0]):1;return a[1]+(b[1]-a[1])*clamp(f,0,1);}}return pts[pts.length-1][1];};
    let prev=notes.length?notes[notes.length-1].g:null,lastDir=0,lastLeap=0,rep=0;
    if(notes.length>1){const a=notes[notes.length-2].g,b=notes[notes.length-1].g;lastDir=Math.sign(b-a);lastLeap=Math.abs(b-a);}
    for(let i=0;i<ons.length;i++){
      const {t,d}=ons[i],c=chAt(t),last=i===ons.length-1,pen=i===ons.length-2,st=strong(t)||d>=2*TPB,tg=tgt(t+d/2);
      let best=null,bs=-1e9;
      if(last&&o.end){for(const g of o.end){const s=-Math.abs(g-(prev==null?g:prev))*.8+(o.hiEnd?g*.05:0)+Rm()*.3;if(s>bs){bs=s;best=g;}}}
      else for(let g=lo;g<=hi;g++){
        const k=mod(g,7),ct=c.g.has(k),r=Rm();
        if(st&&!ct)continue;
        if(S.pent&&(k===3||k===6))continue;
        if(prev!=null){const lp=Math.abs(g-prev);if(lp>(M.leap>=.4&&ct?7:5))continue;
          if(pen&&o.end&&o.cad==='e'&&Math.min(...o.end.map(e=>Math.abs(e-g)))>2)continue;
          if(sc==='minor'&&((mod(prev,7)===5&&k===6)||(mod(prev,7)===6&&k===5))&&(c.alt[6]||0)>0)continue;}
        let s=-Math.abs(g-tg)+(ct?.6:0)+r*.9;
        if(prev!=null){const lp=Math.abs(g-prev);s-=stepCost(lp)*M.wS;
          if(lastLeap>=3&&Math.sign(g-prev)===lastDir&&lp>0)s-=1.5;
          if(lp===0&&rep>=(S.rep||1))s-=2.4;
          const semi=Math.abs(pcOf(g,sc,c.alt)-pcOf(prev,sc,c.alt));if(semi===6)s-=2;}
        if(s>bs){bs=s;best=g;}}
      if(best==null)best=prev==null?o.start:prev;
      if(prev!=null){const dlt=best-prev;rep=dlt===0?rep+1:0;if(dlt!==0){lastDir=Math.sign(dlt);lastLeap=Math.abs(dlt);}}
      notes.push({t,d,g:best});prev=best;
    }
    if(S.pent)for(const n of notes)n.g=five(n.g,chAt(n.t));
    return notes;
  }
  /* an upbeat into a phrase that starts on step g0 */
  function pickup(g0,ticks){
    const n=ticks.length,low=g=>Math.max(lo,g);
    let gs;
    if(n===1)gs=[wpick(Rm,[g0-3,g0-1,g0-4,g0+1],x=>x===g0-3?(mod(g0,7)===0?3:1):x===g0-1?2:1)];
    else if(n===2)gs=wpick(Rm,[[g0-3,g0-3],[g0-3,g0-1],[g0-2,g0-1],[g0+1,g0]],x=>x[0]===g0-3?2:1);
    else gs=wpick(Rm,[[g0-3,g0-2,g0-1],[g0-3,g0-3,g0-3],[g0-4,g0-3,g0-1]],x=>1);
    let t=-ticks.reduce((a,b)=>a+b,0);const out=[];ticks.forEach((d,i)=>{out.push({t,d,g:S.pent?five(low(gs[i])):low(gs[i])});t+=d;});return out;
  }

  /* the phrases, each composed once and repeated: A, C (A's first half, answered), B, R (A's motif at the climax) */
  const H2=S.half||2*TPB;
  const phBars=role=>HAR[role].map(b=>({ch:b.length===1?[{t:0,c:chord(b[0],sc)}]:[{t:0,c:chord(b[0],sc)},{t:H2,c:chord(b[1],sc)}]}));
  const ctOf=(c,around)=>{let best=around,bd=99;for(let g=lo;g<=hi;g++)if(c.g.has(mod(g,7))&&Math.abs(g-around)<bd){bd=Math.abs(g-around);best=g;}return best;};
  const MEL={},PICK={};
  const hiEnd=M.loud&&peak>=7&&Rm()<.6;
  const pickT=Rm()<S.pick?rhTicks(RHS.p[Math.floor(Rm()*RHS.p.length)],RHS.u):null;
  {/* A, or C on its own */
    const role=FM?'A':roles[0],ph=phBars(role);
    const r1=rhPick('m'),r2=Rm()<.45?r1.slice():rhPick('f'),r3=rhPick('f'),r4=rhPick(role==='C'?'e':'h');
    [r1,r2,r3,r4].forEach((r,i)=>ph[i].rh=r);
    const start=ctOf(ph[0].ch[0].c,wpick(Rm,[0,2,4,-3],x=>x===0?3:x===2?2:x===4?2:.5));
    const V=ph[3].ch[ph[3].ch.length-1].c;
    const ends=role==='C'?[hiEnd?7:0]:[1,4,-1,6].filter(g=>V.g.has(mod(g,7))&&g>=lo&&g<=hi);
    MEL[role]=melody(ph,{start,peak:Math.min(hi,peak-(role==='A'?1:0)),peakAt:.55+Rm()*.15,end:ends.length?ends:[4],cad:role==='C'?'e':'h',hiEnd});
    PICK[role]=pickT?pickup(MEL[role][0].g,pickT):null;
    MEL._r1=r1;MEL._r2=r2;
  }
  const A=MEL[FM?'A':roles[0]];
  if((FM||roles.includes('C'))&&!MEL.C){const ph=phBars('C');ph[0].rh=MEL._r1;ph[1].rh=MEL._r2;ph[2].rh=rhPick('f');ph[3].rh=rhPick('e');
    MEL.C=melody(ph,{copy:A,copyT:2*barT,start:A[0].g,peak,peakAt:.6,end:[hiEnd?7:0],cad:'e',hiEnd});PICK.C=PICK.A;}
  if(FM||roles.includes('B')){const ph=phBars('B');const r1=rhPick('m',null);ph[0].rh=r1;ph[1].rh=r1.slice();ph[2].rh=rhPick('f');ph[3].rh=rhPick('h');
    const st0=ctOf(ph[0].ch[0].c,wpick(Rm,[4,5,2,7],x=>x===4?3:x===5?2:1));
    const b1=melody([ph[0]],{start:st0,peak:st0+(Rm()<.5?1:-1),peakAt:.5,end:null,endT:st0});
    const V=ph[3].ch[ph[3].ch.length-1].c,ends=[4,1,6,-1].filter(g=>V.g.has(mod(g,7)));
    MEL.B=melody(ph,{copy:b1,copyT:barT,seq:b1,seqBy:Rm()<.65?-1:1,start:st0,peak:Math.min(hi,peak),peakAt:.75,end:ends.length?ends:[4],cad:'h'});
    PICK.B=Rm()<.4&&pickT?pickup(MEL.B[0].g,pickT):null;}
  if(FM||roles.includes('R')){const ph=phBars('R');ph[0].rh=MEL._r1;ph[1].rh=Rm()<.5?MEL._r2:rhPick('f');ph[2].rh=rhPick('f');ph[3].rh=rhPick('e');
    const up=M.loud&&Rm()<.55?2:0;
    MEL.R=melody(ph,{copy:A,copyT:barT,shift:up,start:A[0].g+up,peak:Math.min(hi,peak+1),peakAt:.5+Rm()*.15,end:[hiEnd||peak>=7?7:0],cad:'e',hiEnd:1});
    PICK.R=PICK.A?pickup(MEL.R[0].g,pickT):null;}

  /* the timeline: segments of bars with their chords and how full the orchestra is */
  const segs=[],chords=[];let bar=0;
  const pushHar=(h,lf)=>{for(let i=0;i<h.length;i++){const b=h[i];b.forEach((s,j)=>{const t=(bar+i)*barT+(j?H2:0),d=b.length===1?barT:(j?barT-H2:H2);chords.push({t,d,s,c:chord(s,sc),lf});});}};
  if(intro){segs.push({k:'intro',b0:0,b1:intro,v:0,int:.5,lf:0});pushHar(introH,0);bar=intro;}
  roles.forEach((r,i)=>{const lf=liftAt>=0&&i>=liftAt?lift:0,v=verseOf[i];
    let int={A:.45,C:.6,B:.72,R:1}[r]+v*.25+M.int;if(v>0&&r==='A')int=Math.max(int,.75);if(roles.length<=2)int=Math.max(int,.7);
    segs.push({k:r,b0:bar,b1:bar+4,v,int:clamp(int,.2,1),lf,last:i===roles.length-1});pushHar(HAR[r],lf);bar+=4;});
  if(coda){const lf=liftAt>=0?lift:0;segs.push({k:'coda',b0:bar,b1:bar+coda,v:lastV,int:1,lf});pushHar(codaH,lf);bar+=coda;}
  /* the key lift starts on the dominant before it */
  if(liftAt>=0){const s=segs.find(x=>x.k==='R'&&x.lf);const pre=s.b0*barT;for(const ch of chords)if(ch.t>=pre-2*TPB&&ch.t<pre)ch.lf=lift;}
  const finT=(N-1)*barT,endT=finT+Math.round(barT*FERM);
  for(const ch of chords)if(ch.t>=finT)ch.d=endT-ch.t;
  const segAt=t=>{for(const s of segs)if(t<s.b1*barT)return s;return segs[segs.length-1];};
  const chAt=t=>{let c=chords[0];for(const x of chords){if(x.t<=t)c=x;else break;}return c;};

  /* ── the parts ── */
  const enabled=c.ins.slice(),mel=enabled.filter(i=>!PERC.includes(i));
  const lead=S.lead.find(i=>mel.includes(i))||mel[0];
  const bassI=S.bass.find(i=>mel.includes(i)&&RANGE[i].bass[0]<56)||null;
  const roleOf={};
  for(const i of mel){if(i===lead)continue;roleOf[i]=S.acc[i]||DEF_ACC[i];}
  const harmonic=r=>['pad','stab','block','pulse','arp','alberti','oompah','drone','power'].includes(r);
  const hasHarm=Object.values(roleOf).some(harmonic);
  const leadAcc=!hasHarm?({piano:'arp',harp:'arp',organ:'pad',strings:'pad',choir:'pad',brass:'pad',horns:'pad',flute:'counter',bells:'peal',glock:'peal',
    guitar:'power',synth:'arp',synpad:'pad',epiano:'block',pipes:'drone',accord:'oompah',
    trumpet:'pad',sax:'pad',harpsi:'arp',marimba:'arp',steeldr:'arp',banjo:'arp',mandolin:'arp',sitar:'drone',koto:'arp',panflute:'drone',chip:'arp'})[lead]:null;
  const tracks={};for(const i of enabled)tracks[i]=[];
  const add=(i,t,d,m,v,a)=>{if(d<=0||!tracks[i])return;tracks[i].push([t,d,m,r2(clamp(v,.05,1)),a]);};
  const midiAt=(g,t)=>{const ch=chAt(t),cc=ch.c,k=mod(g,7);let alt=cc.g.has(k)?(cc.alt[k]||0):0;
    if(!cc.g.has(k)&&S.mode)alt=sc==='minor'?(k===5?1:0):(k===6?-1:0);
    if(!cc.g.has(k)&&sc==='minor'&&k===6&&(cc.alt[6]||0)>0)alt=1;
    return T+pcOf(g,sc,{[k]:alt})+ch.lf;};
  const dyn=s=>M.vel*(.72+.28*s.int);

  /* the melody, laid out: every phrase, its upbeat cutting the note before it short */
  const leadNotes=[];
  segs.forEach(s=>{if(!MEL[s.k])return;const base=s.b0*barT,pre=PICK[s.k];
    if(pre&&base>0){const cut=base+pre[0].t;for(let j=leadNotes.length-1;j>=0;j--){const n=leadNotes[j];if(n.t+n.d>cut){n.d=cut-n.t;if(n.d<=0)leadNotes.splice(j,1);}else break;}
      for(const n of pre)leadNotes.push({t:base+n.t,d:n.d,g:n.g,s});}
    for(const n of MEL[s.k])leadNotes.push({t:base+n.t,d:n.d,g:n.g,s});});
  /* the coda: the cadence again, then the tonic held; a lone held bar just holds the last note */
  {const cs=segs.find(s=>s.k==='coda');
    if(cs){const lastN=leadNotes[leadNotes.length-1];
      if(coda===1&&lastN){lastN.d=endT-lastN.t;}
      else{const g0=lastN?lastN.g:0,ph=[];for(let b=0;b<coda;b++){const t0=(cs.b0+b)*barT,ch=chords.filter(x=>x.t>=t0&&x.t<t0+barT);ph.push({ch:ch.map(x=>({t:x.t-t0,c:x.c})),rh:b===coda-1?rhTicks(RHS.e[0],RHS.u):rhPick(b===coda-2?'h':'f')});}
        const tail=melody(ph,{start:g0,peak:g0+1,peakAt:.3,end:[mod(g0,7)===0?g0:(hiEnd?7:0)],cad:'e'});
        for(const n of tail)leadNotes.push({t:cs.b0*barT+n.t,d:n.d,g:n.g,s:cs});}}}
  /* the last note is held */
  {const ln=leadNotes[leadNotes.length-1];if(ln&&ln.t<finT){ln.d=endT-ln.t;}else if(ln)ln.d=endT-ln.t;}
  /* the notes the player moved (c.mv): each by its own scale steps, alone. Every octave below is still chosen from the
     tune as composed, so moving one note never moves the others; with no moves the tune is the composed one */
  const MV=new Map(c.mv||[]),tune=MV.size?leadNotes.map(n=>MV.has(n.t)?Object.assign({},n,{g:n.g+MV.get(n.t),mv:MV.get(n.t)}):n):leadNotes;
  /* the intro's tune: a fanfare on the opening chords, built from the first motif's rhythm */
  const introNotes=[];
  if(intro&&(S.intro==='fanfare'||S.intro==='riff'||(S.intro==='roll'&&!enabled.includes('drums')))){
    for(let b=0;b<intro;b++){const t0=b*barT,ch=chords.filter(x=>x.t>=t0&&x.t<t0+barT),cc=ch[0].c;
      const rh=b===intro-1?rhTicks(RHS.h[0],RHS.u):(RHS.m[0].includes('T')?rhTicks(RHS.m[0],RHS.u):MEL._r1);
      const tones=[];for(let g=lo;g<=hi;g++)if(cc.g.has(mod(g,7)))tones.push(g);
      let k=Math.max(0,tones.indexOf(ctOf(cc,b===0?-3:0)));let t=t0;
      rh.forEach((d,j)=>{const g=tones[clamp(k+(j===rh.length-1&&b===intro-1?0:j%3),0,tones.length-1)];introNotes.push({t,d,g:b===intro-1&&j===rh.length-1?ctOf(cc,4):g,s:segs[0]});t+=d;});}
    const firstPick=PICK[roles[0]];if(firstPick){const cut=intro*barT+firstPick[0].t;for(let j=introNotes.length-1;j>=0;j--){const n=introNotes[j];if(n.t+n.d>cut){n.d=cut-n.t;if(n.d<=0)introNotes.splice(j,1);}else break;}}
  }

  /* the lead's octave: its tune sits in the middle of its range */
  const fitOct=(i,ns,kind)=>{if(!ns.length)return 0;const [a,b]=RANGE[i][kind];let best=0,bs=1e9;
    const ms=ns.map(n=>midiAt(n.g,n.t));const mean=ms.reduce((x,y)=>x+y,0)/ms.length,mn=Math.min(...ms),mx=Math.max(...ms);
    for(const o of [-24,-12,0,12,24]){const out=Math.max(0,a-(mn+o))+Math.max(0,(mx+o)-b);const s=out*10+Math.abs(mean+o-(a+b)/2);if(s<bs){bs=s;best=o;}}return best;};
  const leadOct=fitOct(lead,leadNotes,'lead');
  if(introNotes.length){const ins=(S.introI||['brass','horns']).find(i=>enabled.includes(i))||lead,o=ins===lead?leadOct:fitOct(ins,leadNotes,'lead');
    for(const n of introNotes)add(ins,n.t,n.d,midiAt(n.g,n.t)+o,dyn(n.s)*.95,0);}
  const melMidi=[];
  for(const n of tune){const m=midiAt(n.g,n.t)+leadOct;melMidi.push({t:n.t,d:n.d,m,mv:n.mv||0});add(lead,n.t,n.d,m,dyn(n.s)*ROLE_VEL.lead*(strong(n.t)?1:.9),0);}
  const melAt=t=>{let m=null;for(const n of melMidi){if(n.t<=t)m=n;else break;}return m;};

  /* voicings: close chords near the last one */
  const absPcs=(ch)=>ch.c.pcs.map(p=>mod(T+p+ch.lf,12));
  function voice(ch,lo2,hi2,n,prev){const pcs=absPcs(ch),cands=[];
    for(let s=lo2;s<lo2+12;s++){let idx=pcs.indexOf(mod(s,12));if(idx<0)continue;const v=[s];let cur=s;
      while(v.length<n){idx=(idx+1)%pcs.length;let nx=cur+1;while(mod(nx,12)!==pcs[idx])nx++;v.push(nx);cur=nx;}
      if(v[v.length-1]<=hi2)cands.push(v);}
    if(!cands.length)return [];let best=cands[0],bs=1e9;const mid=(lo2+hi2)/2;
    for(const v of cands){const s=prev&&prev.length===v.length?v.reduce((a,x,j)=>a+Math.abs(x-prev[j]),0):Math.abs(v.reduce((a,x)=>a+x,0)/v.length-mid)*v.length;if(s<bs){bs=s;best=v;}}
    return best;}
  function bassNote(ch,lo2,hi2,prev){const pc=mod(T+ch.c.bpc+ch.lf,12);let best=null,bs=1e9;const aim=prev!=null?prev:lo2+(hi2-lo2)*.4;
    for(let m=lo2;m<=hi2;m++)if(mod(m,12)===pc&&Math.abs(m-aim)<bs){bs=Math.abs(m-aim);best=m;}return best;}
  const fifthOf=(ch,m)=>{const p=absPcs(ch);const f=p[2]!=null?p[2]:p[p.length-1];let x=m+1;while(mod(x,12)!==f)x++;return x;};

  /* each instrument's accompaniment, chord by chord */
  const dense=mel.length<=3;
  const parts=[];
  for(const i of mel){if(i!==lead&&roleOf[i])parts.push([i,roleOf[i]]);}
  if(leadAcc)parts.push([lead,leadAcc]);
  if(bassI)parts.push([bassI,'bass']);
  const beat=TPB;
  const inKey=(m,lf)=>SCALE[sc].includes(mod(m-T-lf,12));
  for(const [i,role] of parts){
    const R=RANGE[i];let prevV=null,prevB=null,cprev=null;
    const vel=ROLE_VEL[role],art=ART[role];
    for(const ch of chords){
      const s=segAt(ch.t),fin=ch.t>=finT,t0=ch.t,d=ch.d;
      if(s.k==='intro'&&role!=='bass'&&!['pad','drone','arp','oompah','alberti','stab'].includes(role))continue;
      if(!fin&&!dense&&s.int<(ROLE_MIN[role]||0))continue;
      if(s.k==='intro'&&S.intro==='roll'&&enabled.includes('drums')&&role!=='bass'&&role!=='drone')continue;
      const v=dyn(s)*vel;
      if(role==='bass'){const lo2=R.bass[0],hi2=R.bass[1],b=bassNote(ch,lo2,hi2,prevB);if(b==null)continue;prevB=b;
        if(fin||S.bp==='sust'||S.bp==='drone'||(s.k==='intro'&&S.intro!=='vamp')){add(i,t0,d,b,v,1);if(i==='organ'||i==='strings'){if(b-12>=24)add(i,t0,d,b-12,v*.7,1);}continue;}
        if(S.bp==='march'||S.bp==='folk'){for(let t=0;t<d;t+=2*beat)add(i,t0+t,beat,t%(4*beat)===0?b:fifthOf(ch,b)-12>=lo2?fifthOf(ch,b)-12:b,v*(t===0?1:.85),2);continue;}
        if(S.bp==='waltz'){for(let t=0;t<d;t+=barT)add(i,t0+t,beat*.9,b,v,2);continue;}
        if(S.bp==='drive'){const st2=s.int>=.7?beat/2:beat;for(let t=0;t<d;t+=st2)add(i,t0+t,st2*.8,b,v*(t%beat===0?1:.8),2);continue;}
        if(S.bp==='classic'){const nx=chords.find(x=>x.t===t0+d);for(let t=0;t<d;t+=beat){let m=b;
            if(t+beat>=d&&d>=barT&&nx){const nb=bassNote(nx,lo2,hi2,b);if(nb!=null&&nb!==b){const dir=nb>b?-1:1;m=inKey(nb+dir*2,nx.lf)?nb+dir*2:nb+dir;}}
            add(i,t0+t,beat*.9,clamp(m,lo2,hi2),v*(t%(2*beat)===0?1:.8),2);}continue;}
        /* synthwave: the root and its octave in eighths; pop: the 3-3-2 of a dance floor */
        if(S.bp==='octave'){const st2=s.int>=.5?beat/2:beat;let j=0;for(let t=0;t<d;t+=st2,j++)add(i,t0+t,st2*.85,j%2?b+12:b,v*(j%2?.8:1),2);continue;}
        if(S.bp==='pop'){const P2=[0,1.5*beat,3*beat],L2=[1.4*beat,1.4*beat,.9*beat];for(let bt=0;bt<d;bt+=barT)P2.forEach((o,j)=>{if(o<barT&&bt+o<d)add(i,t0+bt+o,Math.min(L2[j],d-bt-o),j===2&&s.int>=.7?b+12:b,v*(j?.85:1),2);});continue;}
        /* a bass line on the bar's own pattern (samba, reggae): the root, its fifth below or its octave */
        if(S.bp==='pat'){const P3=S.bpp||[[0,barT,'r']],f5=fifthOf(ch,b),lo5=f5-12>=lo2?f5-12:f5;
          for(let bt=0;bt<d;bt+=barT)for(const [o,ln,w] of P3){if(o>=barT||bt+o>=d)continue;add(i,t0+bt+o,Math.min(ln,d-bt-o)*.9,w==='5'?lo5:w==='8'&&b+12<=hi2+7?b+12:b,v*(o===0?1:.82),2);}continue;}
        if(S.bp==='modern'){if(s.int>=.9&&d>=barT){add(i,t0,beat*1.4,b,v,2);add(i,t0+beat*1.5,beat*.4,b,v*.7,2);add(i,t0+beat*2.5,beat*1.4,b,v*.8,2);}else add(i,t0,d*.95,b,v,1);continue;}
        add(i,t0,d,b,v,1);continue;}
      if(role==='pad'||role==='drone'){
        if(role==='drone'){const tn=bassNote({c:chord('I',sc),lf:ch.lf},R.pad[0],R.pad[0]+11,null);if(tn==null)continue;
          const fv=tn+7;add(i,t0,d,tn,v,1);add(i,t0,d,fv,v*.85,1);if(R.pad[1]>=tn+12&&s.int>=.6)add(i,t0,d,tn+12,v*.6,1);continue;}
        const n=i==='choir'?4:3,vv=voice(ch,R.pad[0],R.pad[1],n,prevV);prevV=vv;
        const restrike=c.st==='march'&&i==='brass';
        for(const m of vv){if(restrike){for(let t=0;t<d;t+=2*beat)add(i,t0+t,2*beat*.9,m,v,1);}else add(i,t0,d,m,v,1);}continue;}
      if(role==='stab'||role==='oompah'){const vv=voice(ch,R.pad[0],R.pad[1],3,prevV);prevV=vv;
        const offs=[];for(let t=beat;t<d;t+=beat)if(S.str?!S.str.includes(mod(t0+t,barT)):(bpb===3||mod(t0+t,2*beat)!==0))offs.push(t);
        if(fin){for(const m of vv)add(i,t0,d,m,v,1);continue;}
        /* hurry (Midnight Galop): a bass note on every beat, the root and its fifth in turn, and the chord plucked after it */
        if(S.hurry&&!S.mt){const b=role==='oompah'&&i!==bassI?bassNote(ch,R.bass[0],R.bass[1],prevB):null;if(b!=null)prevB=b;
          const f=b==null?0:fifthOf(ch,b),f5=f-12>=R.bass[0]?f-12:f<=R.bass[1]?f:b;
          for(let t=0,j=0;t<d;t+=beat,j++){if(b!=null)add(i,t0+t,beat*.4,j%2?f5:b,v*(j%2?.92:1.05),2);for(const m of vv)add(i,t0+t+beat/2,beat*.3,m,v*.85,2);}continue;}
        if(role==='oompah'&&i!==bassI){const b=bassNote(ch,R.bass[0],R.bass[1],prevB);if(b!=null){prevB=b;
          /* ob (Music hall): the bass on every strong beat of the chord, the root and then the fifth below (above, where
             the range ends) */
          if(S.ob){const f=fifthOf(ch,b),f5=f-12>=R.bass[0]?f-12:f<=R.bass[1]?f:b;let j=0;for(let t=0;t<d;t+=beat){if(offs.includes(t))continue;add(i,t0+t,beat*.8,j?f5:b,v*(j?.95:1.05),2);j++;}}
          else for(let t=0;t<d;t+=barT)add(i,t0+t,beat*.8,b,v*1.05,2);}}
        for(const t of offs)for(const m of vv)add(i,t0+t,beat*.45,m,v*.85,2);continue;}
      if(role==='block'||role==='pulse'){const vv=voice(ch,R.pad[0],R.pad[1],role==='block'?4:3,prevV);prevV=vv;
        if(fin){for(const m of vv)add(i,t0,d,m,v,1);continue;}
        const st2=role==='pulse'?beat/2:(c.bpm<80?2*beat:beat);for(let t=0;t<d;t+=st2)for(const m of vv)add(i,t0+t,st2*(role==='pulse'?.5:.9),m,v*(t%(2*beat)===0?1:.82),2);continue;}
      if(role==='arp'||role==='alberti'){const vv=voice(ch,R.pad[0],Math.min(R.pad[1],R.pad[0]+26),role==='alberti'?3:5,prevV);prevV=vv;if(!vv.length)continue;
        if(fin){vv.forEach((m,j)=>add(i,t0+j*2,d-j*2,m,v*.9,3));continue;}
        const st2=role==='alberti'?(c.bpm<90?3:6):(S.arpT||(S.sub===3||c.st==='fanfare'?4:c.bpm<76?3:6));
        const seq=role==='alberti'?[0,2,1,2]:(Ra()<.5?[0,1,2,3,4,3,2,1]:[0,2,4,2,1,3,4,3]);
        let j=0;for(let t=0;t<d;t+=st2,j++){const m=vv[seq[j%seq.length]%vv.length];add(i,t0+t,st2*2.2,m,v*(t%beat===0?1:.82),3);}continue;}
      if(role==='counter'){if(s.k==='intro'||s.k==='A')continue;const R2=i==='flute'?[Math.max(R.pad[0],72),R.pad[1]+6]:R.pad;
        for(let t=0;t<d;t+=Math.min(d,2*beat)){const at=t0+t,mm=melAt(at),pcs=absPcs(ch);let best=null,bs=-1e9;
          for(let m=R2[0];m<=R2[1];m++){if(!pcs.includes(mod(m,12)))continue;let sc2=-Math.abs(m-(cprev!=null?cprev:(R2[0]+R2[1])/2))*.6+Ra()*.5;
            if(mm){const iv=mod(m-mm.m,12);if(iv===0)sc2-=2;if([3,4,8,9].includes(iv))sc2+=1;if(i==='flute'&&m<mm.m)sc2-=1.5;}
            if(sc2>bs){bs=sc2;best=m;}}
          if(best!=null){cprev=best;add(i,at,Math.min(d-t,2*beat)*.96,best,v,1);}}continue;}
      if(role==='dbl'){continue;}
      /* comping: short chords chopped where the style puts them in the bar (sk), the off-beats unless it says */
      if(role==='comp'){const vv=voice(ch,R.pad[0],R.pad[1],3,prevV);prevV=vv;
        if(fin){for(const m of vv)add(i,t0,d,m,v,1);continue;}
        const SK=S.sk||[6,18,30,42];for(let bs=Math.floor(t0/barT)*barT;bs<t0+d;bs+=barT)for(const o of SK){const at=bs+o;if(o>=barT||at<t0||at>=t0+d)continue;
          for(const m of vv)add(i,at,Math.min(beat*.3,t0+d-at),m,v*(o%beat===0?.88:1),2);}continue;}
      if(role==='power'){/* power chords: root, fifth and octave. The verses chug muted eighths, the choruses ring */
        const pc=mod(T+ch.c.pcs[0]+ch.lf,12);let r0=R.pad[0];while(mod(r0,12)!==pc)r0++;const vv=[r0,r0+7,r0+12];
        if(fin||s.int>=.9){const st2=fin?d:Math.min(d,2*beat);for(let t=0;t<d;t+=st2)for(const m of vv)add(i,t0+t,Math.min(st2,d-t)*.95,m,v*(t%barT===0?1:.88),1);continue;}
        for(let t=0;t<d;t+=beat/2)for(const m of vv.slice(0,2))add(i,t0+t,beat*.42,m,v*(t%beat===0?.95:.75),2);continue;}
      if(role==='peal'){if(ch.t%(2*barT)!==0&&!fin&&ch.t!==s.b0*barT)continue;const pcs=absPcs(ch);let m=R.pad[0];while(mod(m,12)!==pcs[0])m++;
        add(i,t0,Math.max(d,barT),m+12<=R.pad[1]?m+12:m,v,3);if(fin){add(i,t0+3,d,m,v*.8,3);let f5=m;while(mod(f5,12)!==pcs[2%pcs.length])f5++;add(i,t0+6,d,f5,v*.7,3);}continue;}
    }
  }
  /* doubling: an instrument that doubles the tune plays it an octave away when the music is fullest */
  for(const [i,role] of parts){if(role!=='dbl')continue;const o=fitOct(i,leadNotes,'lead');
    for(const n of tune){if(n.s.int<(ROLE_MIN.dbl||0)&&!(mel.length<=3&&n.s.int>=.6))continue;add(i,n.t,n.d,midiAt(n.g,n.t)+o,dyn(n.s)*ROLE_VEL.dbl,0);}}
  /* in the last chorus the choir and the strings join the tune */
  for(const i of ['choir','strings','flute','horns']){if(i===lead||!mel.includes(i)||roleOf[i]==='dbl')continue;
    const last=segs.filter(s=>s.k==='R'&&s.v===lastV&&s.int>=.95);if(!last.length)continue;const o=fitOct(i,leadNotes,'lead');
    if(i==='choir'||(i==='strings'&&lead!=='strings'&&Ra()<.6)||(i==='flute'&&Ra()<.4)){
      for(const n of tune)if(last.includes(n.s))add(i,n.t,n.d,midiAt(n.g,n.t)+o,dyn(n.s)*ROLE_VEL.dbl,0);}}
  /* a singalong (S.sing, Music hall): the instruments it names join the tune in every refrain (C and R), the choir
     everywhere but where the last chorus above already has it */
  if(S.sing){const lastR=segs.filter(s=>s.k==='R'&&s.v===lastV&&s.int>=.95);
    for(const i of S.sing){if(i===lead||!mel.includes(i)||roleOf[i]==='dbl')continue;const o=fitOct(i,leadNotes,'lead');
      const along=segs.filter(s=>(s.k==='C'||s.k==='R')&&!(i==='choir'&&lastR.includes(s)));
      for(const n of tune)if(along.includes(n.s))add(i,n.t,n.d,midiAt(n.g,n.t)+o,dyn(n.s)*ROLE_VEL.dbl,0);}}

  /* the drums */
  if(enabled.includes('drums')){const D0=DR[S.dr]||DR.orch,D=S.mt?{g1:D0.g1?S.mt.dr.g1:null,g2:D0.g2?S.mt.dr.g2:null,f:D0.f?S.mt.dr.f:null,cr:D0.cr,min:D0.min}:D0,per=S.sub===3?bpb*3:bpb*4,u=barT/per;
    const play=(pat,b0,vm)=>{if(!pat)return;for(const [L,str] of Object.entries(pat)){const p=str.replace(/ /g,'');for(let k=0;k<p.length&&k<per;k++){const x=p[k],t=b0+k*u;
      if(x==='.')continue;const kk=DRUM_K[L];if(x==='r'){add('drums',t,u/2,DRUM_K.R,vm*.5,4);add('drums',t+u/2,u/2,DRUM_K.R,vm*.55,4);continue;}
      add('drums',t,u,kk,vm*(x==='x'?1:x==='o'?.72:.38),2);}}};
    for(let b=0;b<N-1;b++){const t0=b*barT,s=segAt(t0),vm=M.vel*(.7+.3*s.int)*(M.loud?1:.8);
      if(s.k==='intro'){if(S.intro==='roll'||S.intro==='swell'){const n=per;for(let k=0;k<n;k++){const t=t0+k*u,cres=(b*n+k)/(intro*n);add('drums',t,u/2,DRUM_K.R,vm*(.25+.5*cres),4);add('drums',t+u/2,u/2,DRUM_K.R,vm*(.28+.5*cres),4);}
          if(b===0)add('drums',t0,u,DRUM_K.B,vm*.9,2);}else if(b===intro-1&&D.f)play(D.f,t0,vm*.8);continue;}
      const inPh=b-s.b0,lastBar=inPh===3&&s.k!=='coda';
      if(s.int<D.min&&!(lastBar&&s.int>=D.min-.25))continue;
      if(lastBar&&D.f)play(D.f,t0,vm);else play(s.int>=.75?D.g2||D.g1:D.g1||(s.int>=.6?D.g2:null),t0,vm);
      if(D.cr&&inPh===0&&s.k==='R'&&s.int>=.9)add('drums',t0,barT,DRUM_K.C,vm,2);}
    /* the end: a roll under the held chord, then the last stroke */
    const vm=M.vel*(M.loud?1:.7);add('drums',finT,u,DRUM_K.B,vm,2);if(D.cr&&M.loud)add('drums',finT,endT-finT,DRUM_K.C,vm,2);
    const rl=endT-finT-(M.loud?TPB:0);for(let t=0;t<rl;t+=u/2)add('drums',finT+t,u/2,S.dr==='tabor'?DRUM_K.T:S.dr==='folk'||S.dr==='bodhran'?DRUM_K.F:DRUM_K.R,vm*(M.loud?.3+.5*t/rl:.45-.3*t/rl),4);
    if(M.loud){add('drums',endT-TPB,TPB,DRUM_K.B,vm,2);add('drums',endT-TPB,TPB,DRUM_K.S,vm,2);}
  }
  /* the drum kit: the style's groove (KIT), hi-hats building through the intro, a fill to end each phrase, a crash on a chorus */
  if(enabled.includes('kit')){const K0=KIT[S.kt]||KIT.ballad,D=S.mt?{g1:S.mt.kit.g1,g2:S.mt.kit.g2,f:S.mt.kit.f,cr:K0.cr,crk:K0.crk,min:K0.min,fin:K0.fin}:K0,per=S.sub===3?bpb*3:bpb*4,u=barT/per;
    const play=(pat,b0,vm)=>{if(!pat)return;for(const [L,str] of Object.entries(pat)){const p=str.replace(/ /g,'');for(let k=0;k<p.length&&k<per;k++){const x=p[k];if(x==='.')continue;
      add('kit',b0+k*u,u,DRUM_K[L],vm*(x==='x'?1:x==='o'?.62:.35),2);}}};
    for(let b=0;b<N-1;b++){const t0=b*barT,s=segAt(t0),vm=M.vel*(.72+.28*s.int)*(M.loud?1:.85);
      if(s.k==='intro'){if(b===intro-1)play(D.f,t0,vm*.85);else play(D.g1.H?{H:D.g1.H}:D.g1.G?{G:D.g1.G,N:D.g1.N}:D.g1.P?{P:D.g1.P,X:D.g1.X}:D.g1.V?{V:D.g1.V,Z:D.g1.Z}:{B:D.g1.B},t0,vm*(.4+.4*b/Math.max(1,intro)));continue;}
      const inPh=b-s.b0,lastBar=inPh===3&&s.k!=='coda';
      if(s.int<D.min&&!(lastBar&&s.int>=D.min-.25))continue;
      play(lastBar?D.f:s.int>=.75?D.g2:D.g1,t0,vm);
      if(D.cr&&inPh===0&&(s.k==='R'||s.k==='C')&&s.int>=.6)add('kit',t0,barT,DRUM_K[D.crk||'C'],vm*.9,2);}
    const vm=M.vel*(M.loud?1:.75);add('kit',finT,u,DRUM_K.B,vm,2);add('kit',finT,endT-finT,DRUM_K[D.fin||'C'],vm*(M.loud?1:.6),2);
    if(M.loud){add('kit',endT-TPB,TPB,DRUM_K.B,vm,2);add('kit',endT-TPB,TPB,DRUM_K.S,vm,2);}
    /* the bell of a style that has one (toll): the keynote, as the key 84 and the note's place in the octave */
    if(S.toll){const at=(t,lf,v)=>add('kit',t,barT,84+mod(T+lf,12),v,3),lf1=liftAt>=0?lift:0;
      for(const s of segs)if(s.k==='intro')for(let b=s.b0;b<s.b1;b++)at(b*barT,0,.95);else if(s.k!=='coda')at(s.b0*barT,s.lf||0,.7);
      for(const [k,v] of [[0,1],[1,.8],[2,.62]])if(finT+k*barT/3<endT)at(finT+k*barT/3,lf1,v);}
    /* the clock of a style that has one (twelve): twelve strokes of the keynote, two to a bar where the anthem has the room and
       one on every beat where it is short, and the twelfth is the last chord's */
    if(S.twelve){const st2=finT>=14*barT?barT/2:TPB,lf1=liftAt>=0?lift:0;for(let j=0;j<12;j++){const t=finT-(11-j)*st2;if(t>=0)add('kit',t,j<11?barT:endT-t,84+mod(T+lf1,12),j<11?.5+.025*j:1,3);}}
    /* the musical box of a style that has one (box): the tune, brought into its two and a half octaves (72 to 103, keys 1 to 32) */
    if(S.box&&tracks[lead]){const top=new Map();for(const n of tracks[lead]){const o=top.get(n[0]);if(!o||n[2]>o[2])top.set(n[0],n);}
      for(const [t,d,m,v] of top.values()){let g=m;while(g<79)g+=12;while(g>103)g-=12;add('kit',t,Math.max(d,TPB),g-71,Math.min(1,v*1.1),3);}}
    /* the tuned glasses of a style that has them (glass): the tune itself, brought into the glasses' two and a half octaves */
    if(S.glass&&tracks[lead]){const top=new Map();for(const n of tracks[lead]){const o=top.get(n[0]);if(!o||n[2]>o[2])top.set(n[0],n);}
      for(const [t,d,m,v] of top.values()){let g=m;while(g<72)g+=12;while(g>103)g-=12;add('kit',t,Math.max(d,TPB),g+24,Math.min(1,v*1.1),3);}}}
  /* the timpani: the tonic and the dominant, rolled at the start and the end, struck on cadences */
  if(enabled.includes('timpani')){const tp=(pc)=>{let m=41;while(mod(m,12)!==mod(pc,12))m++;return m;};
    for(const s of segs){const vm=M.vel*(.7+.3*s.int);
      if(s.k==='intro'){const t0=s.b0*barT,len=Math.min(barT*2,(s.b1-s.b0)*barT),m=tp(T);for(let t=0;t<len;t+=3)add('timpani',t0+t,3,m,vm*(.3+.5*t/len),4);continue;}
      for(let b=s.b0;b<s.b1;b++){const t0=b*barT,ch=chAt(t0),inPh=b-s.b0;if(t0>=finT)continue;
        const isTV=['I','V','V7','I64','v'].includes(ch.s);if(!isTV)continue;
        if(inPh===3||inPh===0&&s.k==='R'||(s.int>=.9&&['march','fanfare','revolutionary'].includes(c.st)))add('timpani',t0,TPB*2,tp(T+(ch.c.r===4?7:0)+ch.lf),vm,2);
        if(s.int>=.9&&['march','fanfare'].includes(c.st))add('timpani',t0+2*TPB,TPB,tp(T+7+ch.lf),vm*.8,2);}}
    const vm=M.vel*(M.loud?1:.7),m=tp(T+(liftAt>=0?lift:0));for(let t=0;t<endT-finT-(M.loud?TPB:0);t+=3)add('timpani',finT+t,3,m,vm*(M.loud?.35+.45*t/(endT-finT):.5-.3*t/(endT-finT)),4);
    if(M.loud)add('timpani',endT-TPB,TPB,m,vm,2);}
  /* the taiko (36 the great drum, 47 the small one): the great drum on the bar and on its second strong beat as the music
     fills, the small one between, a run to end each phrase, the great drum under the last chord */
  if(enabled.includes('taiko')){const per=S.sub===3?bpb*3:bpb*4,u=barT/per;
    for(let b=0;b<N-1;b++){const t0=b*barT,s=segAt(t0),vm=M.vel*(.72+.28*s.int)*(M.loud?1:.85);
      if(s.k==='intro'){if(b===0)add('taiko',t0,barT,36,vm,2);if(b===intro-1)for(let k=Math.floor(per/2);k<per;k++)add('taiko',t0+k*u,u,47,vm*(.45+.5*k/per),2);continue;}
      const inPh=b-s.b0,lastBar=inPh===3&&s.k!=='coda';
      if(s.int<.4&&!lastBar){if(inPh===0)add('taiko',t0,barT,36,vm*.85,2);continue;}
      add('taiko',t0,2*u,36,vm,2);if(s.int>=.7)add('taiko',t0+H2,2*u,36,vm*.9,2);
      if(s.int>=.85)for(let k=2;k<per;k+=4)add('taiko',t0+k*u,u,47,vm*.6,2);
      if(lastBar)for(let k=Math.floor(per/2);k<per;k++)add('taiko',t0+k*u,u,k%2?47:36,vm*(.55+.4*k/per),2);}
    const vm=M.vel*(M.loud?1:.75);add('taiko',finT,endT-finT,36,vm,2);
    if(M.loud){for(let t=TPB;t<endT-finT-TPB;t+=TPB/2)add('taiko',finT+t,TPB/2,47,vm*(.3+.4*t/(endT-finT)),2);add('taiko',endT-TPB,TPB,36,vm,2);}}
  /* handclaps (39): on the off-beats (two and four; two and three in a three), from the refrain on, or all through a gospel
     or a samba; a run to end each phrase, and one on the last chord */
  if(enabled.includes('claps')){const CL=S.cl||(bpb===3?[TPB,2*TPB]:[TPB,3*TPB].filter(x=>x<barT)),always=c.st==='gospel'||c.st==='samba';
    for(let b=0;b<N-1;b++){const t0=b*barT,s=segAt(t0);if(s.k==='intro')continue;const inPh=b-s.b0,lastBar=inPh===3&&s.k!=='coda';
      if(!always&&s.int<.55&&!(lastBar&&s.int>=.4))continue;const vm=M.vel*(.7+.3*s.int);
      for(const o of CL)add('claps',t0+o,TPB/2,39,vm,2);
      if(lastBar&&s.int>=.6)for(let t=barT-2*TPB;t<barT;t+=TPB/2)if(!CL.includes(t))add('claps',t0+t,TPB/2,39,vm*.7,2);}
    add('claps',finT,TPB,39,M.vel,2);}

  for(const i of Object.keys(tracks)){tracks[i].sort((a,b)=>a[0]-b[0]||a[2]-b[2]);if(!tracks[i].length)tracks[i].push([finT,endT-finT,i==='drums'||i==='kit'?DRUM_K.B:i==='taiko'?36:i==='claps'?39:T,.3,1]);}
  /* the parts an instrument sits out (sx): its notes there are left out, and nothing else moves */
  if(c.sx){const off=(i,t)=>{const L=c.sx[segAt(t).k];return !!L&&L.includes(i);};for(const i of Object.keys(tracks))tracks[i]=tracks[i].filter(x=>!off(i,x[0]));}
  const roles2={};for(const i of enabled)roles2[i]=i===lead?'lead':PERC.includes(i)?'rhythm':i===bassI&&!roleOf[i]?'bass':roleOf[i]||'harmony';
  const arr={v:1,cfg:c,bpb,sub:S.sub,tpb:TPB,bars:N,barT,finT,endT,ferm:FERM,bpm:c.bpm,rit:{t0:Math.max(0,finT-barT),t1:finT,a:rit},
    secs:segs.map(s=>({k:s.k,b0:s.b0,b1:s.b1,v:s.v})),chords:chords.map(x=>({t:x.t,d:x.d,s:x.s,l:x.lf})),tracks,lead,roles:roles2,tonic:T,lift:liftAt>=0?lift:0,
    /* the tune as the Studio edits it: [tick, length, pitch, steps moved] */
    mel:melMidi.map(n=>[n.t,n.d,n.m,n.mv]),
    /* the time signature set over the style, the parts the length holds (q), the order played and the intro's and coda's bars */
    ts:c.ts||'',q,form:roles.slice(),intro,coda};
  arr.sec=secAt(arr,endT)+1.2;
  return arr;
}
/* version 2 is a recipe's: compose1 writes both, every recipe of version 1 exactly as it always did */
const COMPOSERS={1:compose1,2:compose1};
/* an arrangement, or null when the anthem cannot be played */
function compose(cfg){const c=norm(cfg);if(!c)return null;return (COMPOSERS[c.v]||COMPOSERS[VERSION])(c);}

/* ── time: ticks to seconds and back, the last bar slowing into the held chord ── */
function secAt(a,t){const spt=60/a.bpm/TPB,{t0,t1,a:k}=a.rit,L=Math.max(1,t1-t0);
  if(t<=t0)return t*spt;if(t<=t1){const x=t-t0;return spt*(t0+x+k*x*x/(2*L));}return spt*(t0+L+k*L/2+(t-t1)*(1+k));}
function tickAt(a,s){const spt=60/a.bpm/TPB,{t0,t1,a:k}=a.rit,L=Math.max(1,t1-t0);
  if(s<=t0*spt)return s/spt;const s1=secAt(a,t1);if(s<=s1){const y=s/spt-t0;return k>0?t0+(-1+Math.sqrt(1+2*k*y/L))/(k/L):t0+y;}return t1+(s-s1)/(spt*(1+k));}
/* which instruments sound at a tick */
function soundingAt(a,t){const out=[];for(const [i,tr] of Object.entries(a.tracks)){let lo=0,hi=tr.length;while(lo<hi){const m=(lo+hi)>>1;if(tr[m][0]<=t)lo=m+1;else hi=m;}
  for(let j=lo-1;j>=0&&j>=lo-24;j--){const n=tr[j];if(n[0]+Math.max(n[1],n[4]>=2?TPB:0)>t){out.push(i);break;}}}return out;}
/* how loud the anthem is over its length, for the waveform: n values from 0 to 1 */
function energy(a,n){const out=new Float32Array(n),T0=a.sec;if(!(T0>0))return out;const w=T0/n;
  for(const [i,tr] of Object.entries(a.tracks)){const g=(MIX[i]||[1])[0]*(i==='drums'||i==='kit'?.6:1);
    for(const x of tr){const s=secAt(a,x[0]),e=secAt(a,x[0]+x[1]),amp=x[3]*g*(x[4]===4?.4:1),perc=x[4]>=2;
      const b0=Math.max(0,Math.floor(s/w)),b1=Math.min(n-1,Math.floor((perc?Math.min(e,s+.5):e)/w));
      for(let b=b0;b<=b1;b++){const mid=(b+.5)*w;out[b]+=amp*(perc?Math.exp(-(mid-s)*4):1)*(x[4]===1?.55:1);}}}
  let mx=0;for(const v of out)mx=Math.max(mx,v);for(let b=0;b<n;b++){const tex=.72+.28*((h32('w'+b+':'+a.cfg.s)%1000)/1000);out[b]=mx?clamp(Math.pow(out[b]/mx,.6)*tex,.05,1):.05;}
  return out;}

/* ── the orchestra ── */
/* each instrument: its level, its place left to right, how much of it reaches the hall */
const MIX={brass:[.8,.22,.2],strings:[1,-.25,.3],drums:[.85,.08,.14],piano:[.9,-.12,.2],organ:[.7,0,.38],flute:[.8,.15,.28],harp:[.9,-.42,.3],
  choir:[1,.05,.42],timpani:[.95,-.2,.26],horns:[.85,.35,.32],bells:[.55,.3,.42],glock:[.6,.42,.3],
  guitar:[.72,-.32,.14],bassgtr:[.95,0,.05],kit:[.85,.05,.12],synth:[.7,.18,.24],synpad:[.75,-.12,.36],epiano:[.85,.14,.2],pipes:[.6,.08,.3],accord:[.72,-.2,.2],
  trumpet:[.78,.28,.22],sax:[.8,-.18,.24],harpsi:[.8,-.3,.22],marimba:[.9,.2,.2],steeldr:[.8,.32,.24],banjo:[.78,-.36,.14],mandolin:[.78,.38,.18],
  sitar:[.75,-.08,.26],koto:[.85,.26,.26],panflute:[.8,-.15,.32],taiko:[.95,-.05,.3],claps:[.7,.12,.3],chip:[.55,0,.1]};
/* a lane's level and place with the player's mix (mx: per cent, -100 to 100) and, in the Studio, one lane played alone (solo) */
function mixLv(i,mx,solo){if(solo&&solo!==i)return 0;const m=mx&&mx[i];return (MIX[i]||[1])[0]*(m?clamp(m[0],0,MX_LV)/100:1);}
function mixPan(i,mx){const m=mx&&mx[i];return m?clamp(m[1]/100,-1,1):(MIX[i]||[1,0])[1];}
const WAVES={piano:[1,.5,.32,.2,.14,.1,.07,.05,.035,.025,.018,.012],organ:[1,.6,.28,.35,0,.14,0,.12,0,.05,0,.04],flute:[1,.14,.06,.02],horn:[1,.45,.25,.15,.08,.05,.03],
  pulse:[1,.707,.333,0,.2,.236,.143,0,.111,.141,.091,0,.077,.101,.067,0]};
const P={ctx:null,out:null,dry:null,rev:null,noise:null,waves:{},pl:new Map(),sess:null,vol:.9};
const mtof=m=>440*Math.pow(2,(m-69)/12);
function lcg(seed){let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296*2-1;};}
function impulse(ctx,secs){const sr=ctx.sampleRate,len=Math.floor(sr*secs),b=ctx.createBuffer(2,len,sr);
  for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch),R=lcg(777+ch*31);let lp=0;const pre=Math.floor(sr*.014);
    for(let i=0;i<len;i++){const t=i/sr,c=.85-.7*(t/secs);lp+=(R()-lp)*c;d[i]=i<pre?0:lp*Math.exp(-t*2.6)*(1-i/len);}}return b;}
function setup(ctx){
  if(P.ctx===ctx)return;P.ctx=ctx;P.pl=new Map();P.waves={};
  const comp=ctx.createDynamicsCompressor();try{comp.threshold.value=-15;comp.knee.value=10;comp.ratio.value=3;comp.attack.value=.006;comp.release.value=.22;}catch(e){}
  const out=ctx.createGain();out.gain.value=P.vol;comp.connect(out);out.connect(ctx.destination);
  const rev=ctx.createConvolver();rev.buffer=impulse(ctx,2.8);rev.connect(comp);
  const nb=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),nd=nb.getChannelData(0),R=lcg(4242);for(let i=0;i<nd.length;i++)nd[i]=R();
  P.dry=comp;P.rev=rev;P.out=out;P.noise=nb;
}
function wave(ctx,name){if(P.waves[name])return P.waves[name];const H=WAVES[name],re=new Float32Array(H.length+1),im=new Float32Array(H.length+1);H.forEach((a,i)=>{im[i+1]=a;});return P.waves[name]=ctx.createPeriodicWave(re,im);}
/* a plucked string (Karplus-Strong), computed once a pitch at a low rate and kept */
function pluck(ctx,m){if(P.pl.has(m))return P.pl.get(m);const sr=22050,f=mtof(m),len=Math.floor(sr*2.4),per=sr/f,N=Math.max(2,Math.floor(per-.5));
  const b=ctx.createBuffer(1,len,sr),y=b.getChannelData(0),R=lcg(m*7919+1),T60=clamp(3.4-(m-40)*.04,.9,3.4),rho=Math.pow(.001,1/(f*T60));let lp=0,mx=0;
  for(let i=0;i<N;i++){lp+=(R()-lp)*.5;y[i]=lp;}
  for(let i=N;i<len;i++){y[i]=rho*.5*(y[i-N]+(i-N-1>=0?y[i-N-1]:0));}
  for(let i=0;i<len;i++)mx=Math.max(mx,Math.abs(y[i]));if(mx>0)for(let i=0;i<len;i++)y[i]/=mx;
  const o={b,rate:(N+.5)/per};P.pl.set(m,o);return o;}

/* envelope: up to the peak, settle to sus, hold, let go */
function env(p,t,a,peak,sus,d,rel,dec){p.setValueAtTime(0.0001,t);p.linearRampToValueAtTime(peak,t+a);if(sus!==1)p.setTargetAtTime(peak*sus,t+a,dec||.15);p.setTargetAtTime(0,t+Math.max(d,a+.01),rel/3);}
function osc(S,type,f,t,stop,det){const o=S.ctx.createOscillator();if(typeof type==='string')o.type=type;else o.setPeriodicWave(type);o.frequency.value=f;if(det)o.detune.value=det;o.start(t);o.stop(stop);S.keep(o);return o;}
function noise(S,t,stop){const n=S.ctx.createBufferSource();n.buffer=P.noise;n.loop=true;n.start(t,(t*7.13)%1.5);n.stop(stop);S.keep(n);return n;}
/* vibrato: one wobble an instrument, shared by its notes */
const VIB={strings:7,flute:8,choir:14,guitar:9,synth:11,trumpet:6,sax:12,panflute:5,chip:18};
/* the electric guitar's overdrive: a soft clip, made once */
function dist(){if(P.dist)return P.dist;const n=2048,cv=new Float32Array(n),k=4,tk=Math.tanh(k);for(let i=0;i<n;i++)cv[i]=Math.tanh(k*(i/(n-1)*2-1))/tk;return P.dist=cv;}
function vib(S,i){if(S.vib[i])return S.vib[i];const g=S.ctx.createGain();g.gain.value=VIB[i]||6;S.lfo.connect(g);return S.vib[i]=g;}
function filt(S,type,f,q){const b=S.ctx.createBiquadFilter();b.type=type;b.frequency.value=f;if(q!=null)b.Q.value=q;return b;}
const V={
  brass(S,t,d,m,v,a,bus){const c=S.ctx,f=mtof(m),short=a===2,at=short?.02:.045,rel=short?.08:.14,end=t+d+rel+.1,g=c.createGain(),lp=filt(S,'lowpass',f,.9);
    const top=Math.min(9500,f*(2.4+5*v)),sus=Math.min(8500,f*(1.8+3.2*v));
    lp.frequency.setValueAtTime(f*1.1,t);lp.frequency.linearRampToValueAtTime(top,t+at+.02);lp.frequency.setTargetAtTime(sus,t+at+.02,.18);lp.frequency.setTargetAtTime(f*1.2,t+Math.max(d,at+.03),rel/3);
    for(const det of [-6,7]){const o=osc(S,'sawtooth',f,t,end);o.detune.setValueAtTime(det-24,t);o.detune.linearRampToValueAtTime(det,t+.05);o.connect(lp);}
    lp.connect(g);g.connect(bus);env(g.gain,t,at,.085*(.35+.65*v),.82,d,rel);},
  horns(S,t,d,m,v,a,bus){const c=S.ctx,f=mtof(m),short=a===2,at=short?.035:.08,rel=short?.1:.2,end=t+d+rel+.1,g=c.createGain(),lp=filt(S,'lowpass',Math.min(5000,f*(1.4+2.2*v)),.6);
    osc(S,'sawtooth',f,t,end,-4).connect(lp);osc(S,wave(c,'horn'),f,t,end,3).connect(lp);lp.connect(g);g.connect(bus);env(g.gain,t,at,.09*(.35+.65*v),.85,d,rel);},
  strings(S,t,d,m,v,a,bus){const c=S.ctx,f=mtof(m);if(a===3)return V.harp(S,t,Math.min(d,.4),m,v*.8,a,bus,1);
    const short=a===2,at=short?.025:a===1?clamp(d*.35,.12,.45):.08,rel=short?.09:a===1?.45:.28,end=t+d+rel+.1,g=c.createGain(),lp=filt(S,'lowpass',Math.min(7500,f*(3+3.5*v)),.5),vb=short?null:vib(S,'strings');
    const dets=a===1?[-8,7]:[-9,1,8];for(const det of dets){const o=osc(S,'sawtooth',f,t,end,det);if(vb)vb.connect(o.detune);o.connect(lp);}
    lp.connect(g);g.connect(bus);env(g.gain,t,at,(a===1?.068:.05)*(.35+.65*v),1,d,rel);},
  piano(S,t,d,m,v,a,bus){const c=S.ctx,f=mtof(m),tau=clamp(4.2-(m-36)*.05,.8,4.2),end=t+Math.min(d+.5,tau*1.6),g=c.createGain(),lp=filt(S,'lowpass',Math.min(12000,f*(6+8*v)),.4),w=wave(c,'piano');
    lp.frequency.setTargetAtTime(Math.min(9000,f*2.4),t+.01,tau*.3);osc(S,w,f,t,end).connect(lp);const o2=c.createGain();o2.gain.value=.55;osc(S,w,f,t,end,4).connect(o2);o2.connect(lp);
    const pk=.13*(.3+.7*v);g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(pk,t+.005);g.gain.setTargetAtTime(0,t+.005,tau/4.5);g.gain.setTargetAtTime(0,t+Math.max(d,.05),.09);
    const h=c.createGain(),hb=filt(S,'bandpass',Math.min(7000,f*3),1);noise(S,t,t+.04).connect(hb);hb.connect(h);h.gain.setValueAtTime(.05*v,t);h.gain.setTargetAtTime(0,t,.008);h.connect(bus);
    lp.connect(g);g.connect(bus);},
  organ(S,t,d,m,v,a,bus){const c=S.ctx,f=mtof(m),rel=.12,end=t+d+rel+.1,g=c.createGain(),w=wave(c,'organ');
    osc(S,w,f,t,end).connect(g);const o2=c.createGain();o2.gain.value=.45;osc(S,w,f,t,end,3).connect(o2);o2.connect(g);
    if(m<64){const o3=c.createGain();o3.gain.value=.35;osc(S,'sine',f/2,t,end).connect(o3);o3.connect(g);}
    const ch=c.createGain(),cb=filt(S,'bandpass',Math.min(8000,f*2),2);noise(S,t,t+.06).connect(cb);cb.connect(ch);ch.gain.setValueAtTime(.015*v,t);ch.gain.setTargetAtTime(0,t+.01,.02);ch.connect(bus);
    g.connect(bus);env(g.gain,t,.045,.05*(.6+.4*v),1,d,rel);},
  flute(S,t,d,m,v,a,bus){const c=S.ctx,f=mtof(m),rel=.1,end=t+d+rel+.1,g=c.createGain(),vb=vib(S,'flute');
    const o=osc(S,wave(c,'flute'),f,t,end);vb.connect(o.detune);o.connect(g);
    const br=c.createGain(),bb=filt(S,'bandpass',Math.min(9000,f*1.3),.7);noise(S,t,end).connect(bb);bb.connect(br);br.gain.value=.25;br.connect(g);
    g.connect(bus);const pk=.11*(.35+.65*v);g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(pk*1.15,t+.05);g.gain.setTargetAtTime(pk,t+.05,.05);g.gain.setTargetAtTime(0,t+Math.max(d,.07),rel/3);},
  harp(S,t,d,m,v,a,bus,pizz){const c=S.ctx,p=pluck(c,m),src=c.createBufferSource(),f=mtof(m);src.buffer=p.b;src.playbackRate.value=p.rate;
    const ring=pizz?Math.max(.25,d):Math.min(Math.max(d,.6)+1.4,2.3),g=c.createGain(),lp=filt(S,'lowpass',Math.min(9000,f*(pizz?3:4+8*v)),.3);
    g.gain.setValueAtTime(.42*(.3+.7*v),t);g.gain.setTargetAtTime(0,t+ring-.2,.07);src.connect(lp);lp.connect(g);g.connect(bus);src.start(t);src.stop(t+ring+.15);S.keep(src);},
  choir(S,t,d,m,v,a,bus){const c=S.ctx,f=mtof(m),at=clamp(d*.4,.08,.35),rel=.45,end=t+d+rel+.1,g=c.createGain(),vb=vib(S,'choir');
    const F=m>=60?[[800,5,1],[1150,7,.55],[2900,9,.22]]:[[650,5,1],[1080,7,.5],[2650,9,.2]];
    const src=c.createGain();for(const det of [-12,10]){const o=osc(S,'sawtooth',f,t,end,det);vb.connect(o.detune);o.connect(src);}
    for(const [ff,q,amp] of F){const b=filt(S,'bandpass',ff,q),ag=c.createGain();ag.gain.value=amp;src.connect(b);b.connect(ag);ag.connect(g);}
    const fs=c.createGain();fs.gain.value=.18;osc(S,'sine',f,t,end).connect(fs);fs.connect(g);
    g.connect(bus);env(g.gain,t,at,.22*(.35+.65*v),1,d,rel);},
  timpani(S,t,d,m,v,a,bus){const c=S.ctx,f=mtof(m),roll=a===4,tau=roll?.22:.55,end=t+(roll?.7:2.2),g=c.createGain();
    [[1,1],[1.5,.32],[1.98,.16]].forEach(([r,amp])=>{const o=osc(S,'sine',f*r,t,end);o.frequency.setValueAtTime(f*r*1.012,t);o.frequency.setTargetAtTime(f*r,t,.05);const ag=c.createGain();ag.gain.value=amp;o.connect(ag);ag.connect(g);});
    const th=c.createGain(),tl=filt(S,'lowpass',260,.7);noise(S,t,t+.1).connect(tl);tl.connect(th);th.gain.setValueAtTime(.5*v,t);th.gain.setTargetAtTime(0,t,.02);th.connect(bus);
    g.gain.setValueAtTime(.4*(.3+.7*v),t);g.gain.setTargetAtTime(0,t,tau);g.connect(bus);},
  bells(S,t,d,m,v,a,bus){const c=S.ctx,base=mtof(m)/2,g=c.createGain();g.gain.value=.09*(.4+.6*v);g.connect(bus);
    [[.5,.35,3.5],[1,.5,2.8],[1.19,.3,2.2],[1.5,.18,1.8],[2,.42,2],[2.74,.12,1.2],[3,.1,1],[4.1,.06,.7]].forEach(([r,amp,dec])=>{const o=osc(S,'sine',base*r,t,t+dec*2.2);const ag=c.createGain();
      ag.gain.setValueAtTime(amp,t);ag.gain.setTargetAtTime(0,t,dec/2.3);o.connect(ag);ag.connect(g);});},
  glock(S,t,d,m,v,a,bus){const c=S.ctx,f=mtof(m),g=c.createGain();g.gain.value=.1*(.4+.6*v);g.connect(bus);
    [[1,1,1.1],[2.76,.3,.35],[5.4,.1,.12]].forEach(([r,amp,dec])=>{const o=osc(S,'sine',f*r,t,t+dec*2.5);const ag=c.createGain();ag.gain.setValueAtTime(amp,t);ag.gain.setTargetAtTime(0,t,dec/2.3);o.connect(ag);ag.connect(g);});},
  drums(S,t,d,k,v,a,bus){const c=S.ctx,g=c.createGain();g.connect(bus);
    if(k===35){const o=osc(S,'sine',95,t,t+.7);o.frequency.setValueAtTime(95,t);o.frequency.exponentialRampToValueAtTime(46,t+.13);o.connect(g);g.gain.setValueAtTime(.9*v,t);g.gain.setTargetAtTime(0,t+.02,.13);
      const cg=c.createGain(),cl=filt(S,'lowpass',1300,.7);noise(S,t,t+.03).connect(cl);cl.connect(cg);cg.gain.setValueAtTime(.12*v,t);cg.gain.setTargetAtTime(0,t,.008);cg.connect(bus);return;}
    if(k===38||k===37){const roll=k===37,dec=roll?.05:.11,ng=c.createGain(),hp=filt(S,'highpass',1100,.7),bp=filt(S,'bandpass',3600,.6);noise(S,t,t+dec*5).connect(hp);hp.connect(bp);bp.connect(ng);
      ng.gain.setValueAtTime((roll?.28:.42)*v,t);ng.gain.setTargetAtTime(0,t,dec);ng.connect(g);g.gain.value=1;
      if(!roll){const o=osc(S,'triangle',195,t,t+.2);o.frequency.setValueAtTime(195,t);o.frequency.exponentialRampToValueAtTime(150,t+.04);const bg=c.createGain();bg.gain.setValueAtTime(.32*v,t);bg.gain.setTargetAtTime(0,t,.04);o.connect(bg);bg.connect(g);}return;}
    if(k===49){const hp=filt(S,'highpass',4800,.5);noise(S,t,t+3).connect(hp);hp.connect(g);g.gain.setValueAtTime(.26*v,t);g.gain.setTargetAtTime(0,t+.01,.6);
      const sh=c.createGain(),sb=filt(S,'bandpass',8800,.8);noise(S,t,t+2).connect(sb);sb.connect(sh);sh.gain.setValueAtTime(.18*v,t);sh.gain.setTargetAtTime(0,t,.3);sh.connect(bus);return;}
    if(k===45){const o=osc(S,'triangle',230,t,t+.4);o.frequency.setValueAtTime(230,t);o.frequency.exponentialRampToValueAtTime(165,t+.06);o.connect(g);g.gain.setValueAtTime(.5*v,t);g.gain.setTargetAtTime(0,t,.09);
      const ng=c.createGain(),bp=filt(S,'bandpass',1700,1);noise(S,t,t+.12).connect(bp);bp.connect(ng);ng.gain.setValueAtTime(.16*v,t);ng.gain.setTargetAtTime(0,t,.03);ng.connect(bus);return;}
    if(k===41){const o=osc(S,'sine',112,t,t+.6);o.frequency.setValueAtTime(112,t);o.frequency.exponentialRampToValueAtTime(72,t+.09);o.connect(g);g.gain.setValueAtTime(.7*v,t);g.gain.setTargetAtTime(0,t,.14);
      const ng=c.createGain(),lp=filt(S,'lowpass',650,.7);noise(S,t,t+.08).connect(lp);lp.connect(ng);ng.gain.setValueAtTime(.18*v,t);ng.gain.setTargetAtTime(0,t,.02);ng.connect(bus);}},
  /* overdriven: two saws through a soft clip and a speaker's band; muted chugs (a 2) are short and dark */
  guitar(S,t,d,m,v,a,bus){const c=S.ctx,f=mtof(m),mute=a===2,rel=mute?.04:.2,end=t+d+rel+.1,pre=c.createGain(),ws=c.createWaveShaper(),hp=filt(S,'highpass',100,.7),pk=filt(S,'peaking',1500,1),lp=filt(S,'lowpass',mute?1800:3400,.9),g=c.createGain();
    pk.gain.value=4;ws.curve=dist();try{ws.oversample='2x';}catch(e){}pre.gain.value=mute?3:5;
    const vb=a===0?vib(S,'guitar'):null;for(const det of [-6,6]){const o=osc(S,'sawtooth',f,t,end,det);if(vb)vb.connect(o.detune);o.connect(pre);}
    pre.connect(ws);ws.connect(hp);hp.connect(pk);pk.connect(lp);lp.connect(g);g.connect(bus);const lv=.05*(.4+.6*v);
    g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(lv,t+.006);g.gain.setTargetAtTime(lv*(mute?.3:.7),t+.006,mute?.05:.9);g.gain.setTargetAtTime(0,t+Math.max(d,.02),rel/3);},
  bassgtr(S,t,d,m,v,a,bus){const c=S.ctx,f=mtof(m),rel=.07,end=t+d+rel+.1,g=c.createGain(),lp=filt(S,'lowpass',Math.min(3000,f*(4+4*v)),1.2),sg=c.createGain();
    lp.frequency.setTargetAtTime(Math.min(1200,f*2.2),t+.01,.12);osc(S,'sawtooth',f,t,end).connect(lp);sg.gain.value=.9;osc(S,'sine',f,t,end).connect(sg);sg.connect(g);lp.connect(g);g.connect(bus);
    const lv=.14*(.4+.6*v);g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(lv,t+.005);g.gain.setTargetAtTime(lv*.55,t+.005,.35);g.gain.setTargetAtTime(0,t+Math.max(d,.03),rel/3);},
  /* a saw and a square, the filter opening on each note; arpeggios (a 3) are plucks */
  synth(S,t,d,m,v,a,bus){const c=S.ctx,f=mtof(m),short=a===2||a===3,rel=short?.06:.18,end=t+d+rel+.1,g=c.createGain(),lp=filt(S,'lowpass',f*2,3),vb=a===0&&d>.3?vib(S,'synth'):null;
    lp.frequency.setValueAtTime(f*1.5,t);lp.frequency.linearRampToValueAtTime(Math.min(12000,f*(short?5:8)*(.5+.5*v)),t+.012);lp.frequency.setTargetAtTime(Math.min(9000,f*(short?2:3.5)),t+.012,short?.06:.25);
    for(const [ty,det] of [['sawtooth',-7],['square',7]]){const o=osc(S,ty,f,t,end,det);if(vb)vb.connect(o.detune);o.connect(lp);}
    lp.connect(g);g.connect(bus);env(g.gain,t,.008,.06*(.4+.6*v),short?.5:.8,d,rel,short?.08:.3);},
  synpad(S,t,d,m,v,a,bus){const c=S.ctx,f=mtof(m),at=clamp(d*.4,.15,.7),rel=.8,end=t+d+rel+.2,g=c.createGain(),lp=filt(S,'lowpass',f*1.5,.8);
    lp.frequency.setValueAtTime(f*1.2,t);lp.frequency.linearRampToValueAtTime(Math.min(6000,f*(2.5+3*v)),t+at*1.4);
    for(const det of [-14,-5,5,14])osc(S,'sawtooth',f,t,end,det).connect(lp);
    lp.connect(g);g.connect(bus);env(g.gain,t,at,.028*(.4+.6*v),1,d,rel);},
  /* two sines, one bending the other (its brightness fading), and a tine's ping */
  epiano(S,t,d,m,v,a,bus){const c=S.ctx,f=mtof(m),tau=clamp(3.2-(m-40)*.035,.7,3.2),end=t+Math.min(d+.6,tau*1.5),g=c.createGain();
    const car=osc(S,'sine',f,t,end),mo=osc(S,'sine',f,t,end),mg=c.createGain();mg.gain.setValueAtTime(f*(1+2.2*v),t);mg.gain.setTargetAtTime(f*.25,t,.18);mo.connect(mg);mg.connect(car.frequency);car.connect(g);
    const tn=osc(S,'sine',f*7,t,t+.3),tg=c.createGain();tg.gain.setValueAtTime(.12*v,t);tg.gain.setTargetAtTime(0,t,.03);tn.connect(tg);tg.connect(g);
    const pk=.11*(.35+.65*v);g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(pk,t+.004);g.gain.setTargetAtTime(0,t+.004,tau/4);g.gain.setTargetAtTime(0,t+Math.max(d,.05),.12);g.connect(bus);},
  /* the chanter nasal and steady (a bagpipe has no loud and soft); held chords (a 1) are the drones */
  pipes(S,t,d,m,v,a,bus){const c=S.ctx,f=mtof(m),drone=a===1,rel=.05,end=t+d+rel+.1,g=c.createGain(),hp=filt(S,'highpass',drone?60:400,.7),pk=filt(S,'peaking',drone?600:1300,1.5),lp=filt(S,'lowpass',drone?2200:5200,.7);
    pk.gain.value=8;for(const det of [-3,4])osc(S,drone?'sawtooth':'square',f,t,end,det).connect(hp);
    hp.connect(pk);pk.connect(lp);lp.connect(g);g.connect(bus);const lv=(drone?.03:.05)*(.6+.4*v);
    g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(lv,t+.015);g.gain.setTargetAtTime(0,t+Math.max(d,.03),rel/3);},
  /* three reeds, one flat and one sharp, beating as a musette does */
  accord(S,t,d,m,v,a,bus){const c=S.ctx,f=mtof(m),short=a===2,rel=short?.05:.1,end=t+d+rel+.1,g=c.createGain(),lp=filt(S,'lowpass',Math.min(7000,f*(4+4*v)),.6),bp=filt(S,'peaking',1800,1.2);
    bp.gain.value=3;for(const det of [-11,0,12])osc(S,det?'sawtooth':'square',f,t,end,det).connect(lp);
    lp.connect(bp);bp.connect(g);g.connect(bus);env(g.gain,t,short?.015:.05,.04*(.4+.6*v),.9,d,rel);},
  kit(S,t,d,k,v,a,bus){const c=S.ctx,g=c.createGain();g.connect(bus);
    if(k===35){const o=osc(S,'sine',150,t,t+.5);o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(48,t+.07);o.connect(g);g.gain.setValueAtTime(1.1*v,t);g.gain.setTargetAtTime(0,t+.01,.12);
      const cg=c.createGain(),cl=filt(S,'highpass',2500,.7);noise(S,t,t+.012).connect(cl);cl.connect(cg);cg.gain.setValueAtTime(.2*v,t);cg.gain.setTargetAtTime(0,t,.004);cg.connect(bus);return;}
    if(k===38||k===37){const roll=k===37,ng=c.createGain(),hp=filt(S,'highpass',1400,.7),bp=filt(S,'bandpass',4200,.5);noise(S,t,t+.35).connect(hp);hp.connect(bp);bp.connect(ng);
      ng.gain.setValueAtTime((roll?.3:.5)*v,t);ng.gain.setTargetAtTime(0,t,roll?.04:.09);ng.connect(g);g.gain.value=1;
      const o=osc(S,'triangle',220,t,t+.2);o.frequency.setValueAtTime(220,t);o.frequency.exponentialRampToValueAtTime(170,t+.05);const bg=c.createGain();bg.gain.setValueAtTime(.38*v,t);bg.gain.setTargetAtTime(0,t,.05);o.connect(bg);bg.connect(g);return;}
    if(k===39){const bp=filt(S,'bandpass',1200,1.6),ng=c.createGain();noise(S,t,t+.3).connect(bp);bp.connect(ng);ng.connect(g);g.gain.value=1;
      [0,.011,.022].forEach((o,j)=>{ng.gain.setValueAtTime(.55*v,t+o);ng.gain.setTargetAtTime(0,t+o,j===2?.08:.006);});return;}
    if(k===42||k===46){const open=k===46,hp=filt(S,'highpass',7500,.6),bp=filt(S,'bandpass',10000,.9);noise(S,t,t+(open?.6:.08)).connect(hp);hp.connect(bp);bp.connect(g);g.gain.setValueAtTime((open?.22:.18)*v,t);g.gain.setTargetAtTime(0,t,open?.16:.022);return;}
    if(k===49){const hp=filt(S,'highpass',5000,.5);noise(S,t,t+2.5).connect(hp);hp.connect(g);g.gain.setValueAtTime(.24*v,t);g.gain.setTargetAtTime(0,t+.01,.55);return;}
    /* a glass filled to pitch and tapped with a spoon (96 to 127, Table Music's), its key two octaves over the note: a pure tone
       and the glass's own, which is not quite in tune with it, a clink, and a slow shiver in the wine */
    if(k>=96){const f=mtof(k-24),L=clamp(2.6-(k-96)*.045,1.1,2.6),g2=c.createGain(),lo=osc(S,'sine',4.6+(k%5)*.3,t,t+L),lg=c.createGain();lg.gain.value=.12;lo.connect(lg);lg.connect(g2.gain);
      [[1,1,1],[2.32,.3,.5],[4.25,.16,.22],[6.63,.07,.1]].forEach(([r,w,e])=>{const o=osc(S,'sine',Math.min(15000,f*r),t,t+L),h=c.createGain();h.gain.setValueAtTime(.0001,t);h.gain.linearRampToValueAtTime(w,t+.002);h.gain.setTargetAtTime(0,t+.003,L*e/4);o.connect(h);h.connect(g2);});
      const hp=filt(S,'highpass',5200,.8),ng=c.createGain();noise(S,t,t+.03).connect(hp);hp.connect(ng);ng.gain.setValueAtTime(.3,t);ng.gain.setTargetAtTime(0,t,.005);ng.connect(g2);g2.connect(g);g.gain.value=.2*(.4+.6*v);return;}
    /* a tooth of a musical box's comb (1 to 32, Midnight Galop's), its key 71 under the note: a steel tongue plucked by a pin, its
       overtones far apart and soon gone, and the tick of the pin */
    if(k>=1&&k<=32){const f=mtof(k+71),L=clamp(1.9-k*.03,.8,1.9),g2=c.createGain();
      [[1,1,1],[2.01,.2,.7],[5.4,.26,.2],[8.9,.1,.09]].forEach(([r,w,e])=>{if(f*r>15000)return;const o=osc(S,'sine',f*r,t,t+L),h=c.createGain();h.gain.setValueAtTime(.0001,t);h.gain.linearRampToValueAtTime(w,t+.0015);h.gain.setTargetAtTime(0,t+.002,L*e/4.5);o.connect(h);h.connect(g2);});
      const bp=filt(S,'bandpass',3900,2),ng=c.createGain();noise(S,t,t+.02).connect(bp);bp.connect(ng);ng.gain.setValueAtTime(.4,t);ng.gain.setTargetAtTime(0,t,.003);ng.connect(g2);g2.connect(g);g.gain.value=.2*(.4+.6*v);return;}
    /* hooves on a road (77 the near pair, 78 the off pair, a little higher): a hollow clop with the stone under it */
    if(k===77||k===78){const f0=k===77?560:720,o=osc(S,'sine',f0*1.25,t,t+.14),bp=filt(S,'bandpass',f0*1.9,3),ng=c.createGain(),og=c.createGain();o.frequency.setValueAtTime(f0*1.25,t);o.frequency.exponentialRampToValueAtTime(f0,t+.018);
      og.gain.setValueAtTime(.8,t);og.gain.setTargetAtTime(0,t+.003,.021);o.connect(og);og.connect(g);noise(S,t,t+.05).connect(bp);bp.connect(ng);ng.gain.setValueAtTime(1.1,t);ng.gain.setTargetAtTime(0,t,.009);ng.connect(g);g.gain.value=.34*v;return;}
    /* the dinner gong (52): a silver tray, struck in the middle, that swells before it fades */
    if(k===52){const g2=c.createGain();[[98,1,1.5],[147.5,.7,1.2],[211,.55,.9],[293,.5,.8],[402,.34,.6],[587,.22,.45],[829,.14,.3]].forEach(([f,w,e],j)=>{const o=osc(S,'sine',f*1.012,t,t+4),h=c.createGain();o.frequency.setTargetAtTime(f,t,.12);h.gain.setValueAtTime(.0001,t);h.gain.linearRampToValueAtTime(w,t+.006+j*.012);h.gain.setTargetAtTime(0,t+.02+j*.012,e);o.connect(h);h.connect(g2);});
      const bp=filt(S,'bandpass',900,.7),ng=c.createGain();noise(S,t,t+1.4).connect(bp);bp.connect(ng);ng.gain.setValueAtTime(.02,t);ng.gain.linearRampToValueAtTime(.24,t+.09);ng.gain.setTargetAtTime(0,t+.09,.28);ng.connect(g2);g2.connect(g);g.gain.value=.17*v;return;}
    /* castanets (75), or a claw: two dry clicks, one just after the other */
    if(k===75){[0,.013].forEach((o,j)=>{const bp=filt(S,'bandpass',j?2500:2150,5),ng=c.createGain();noise(S,t+o,t+o+.05).connect(bp);bp.connect(ng);ng.gain.setValueAtTime(j?1.5:1,t+o);ng.gain.setTargetAtTime(0,t+o,.0075);ng.connect(g);});
      const w=osc(S,'triangle',1480,t,t+.05),wg=c.createGain();wg.gain.setValueAtTime(.5,t);wg.gain.setTargetAtTime(0,t,.009);w.connect(wg);wg.connect(g);g.gain.value=.42*v;return;}
    /* a copper pot (47): a small kettle drum with a ring to it */
    if(k===47){const o=osc(S,'sine',132,t,t+.9),bg=c.createGain();o.frequency.setValueAtTime(132,t);o.frequency.exponentialRampToValueAtTime(98,t+.09);bg.gain.setValueAtTime(.95,t);bg.gain.setTargetAtTime(0,t+.01,.13);o.connect(bg);bg.connect(g);
      [[421,.2,.11],[688,.13,.08],[1130,.07,.05]].forEach(([f,w,e])=>{const q=osc(S,'sine',f,t,t+.7),h=c.createGain();h.gain.setValueAtTime(w,t);h.gain.setTargetAtTime(0,t+.002,e);q.connect(h);h.connect(g);});
      const ng=c.createGain(),lp=filt(S,'lowpass',1800,.7);noise(S,t,t+.03).connect(lp);lp.connect(ng);ng.gain.setValueAtTime(.35,t);ng.gain.setTargetAtTime(0,t,.006);ng.connect(g);g.gain.value=.9*v;return;}
    /* the church bell (84 to 95, Danse Macabre's), its key the note it tolls */
    if(k>=84&&k<96){V.bells(S,t,d,k-24,1.6*v,a,bus);return;}
    /* a hand bell of the festival kind, struck inside with a horn: ringing (81), or stopped with a finger (80) */
    if(k===80||k===81){const open=k===81,g2=c.createGain(),hp=filt(S,'highpass',1500,.7),L=open?.75:.09;[[2093,1],[3387,.55],[4945,.4],[6272,.22]].forEach(([f,w])=>{const o=osc(S,'sine',f,t,t+L),h=c.createGain();h.gain.setValueAtTime(w,t);h.gain.setTargetAtTime(0,t+.004,(open?.16:.018)/(1+f/6000));o.connect(h);h.connect(g2);});
      const ng=c.createGain();noise(S,t,t+.02).connect(ng);ng.gain.setValueAtTime(.5,t);ng.gain.setTargetAtTime(0,t,.004);ng.connect(g2);g2.connect(hp);hp.connect(g);g.gain.value=(open?.13:.12)*v;return;}
    /* a woodblock (76, Music hall's): a hollow knock, pitched, and gone at once */
    if(k===76){const o=osc(S,'triangle',1250,t,t+.12),o2=osc(S,'sine',1870,t,t+.08),g2=c.createGain();g2.gain.value=.35;o.connect(g);o2.connect(g2);g2.connect(g);
      g.gain.setValueAtTime(.3*v,t);g.gain.setTargetAtTime(0,t+.002,.022);return;}
    if(k===45||k===50){const f0=k===50?190:120,o=osc(S,'sine',f0,t,t+.5);o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f0*.6,t+.15);o.connect(g);g.gain.setValueAtTime(.7*v,t);g.gain.setTargetAtTime(0,t,.13);}},
  /* ── the third edition ── */
  /* a saw and a square, bright through a brassy peak, the lip settling onto the note; short notes (a 2) are tongued */
  trumpet(S,t,d,m,v,a,bus){const c=S.ctx,f=mtof(m),short=a===2,at=short?.015:.035,rel=short?.06:.12,end=t+d+rel+.1,g=c.createGain(),lp=filt(S,'lowpass',f,1.2),pk=filt(S,'peaking',1500,1.1),vb=!short&&d>.35?vib(S,'trumpet'):null;
    pk.gain.value=5;lp.frequency.setValueAtTime(f*1.2,t);lp.frequency.linearRampToValueAtTime(Math.min(11000,f*(3.5+6*v)),t+at);lp.frequency.setTargetAtTime(Math.min(9000,f*(2.6+3.5*v)),t+at,.15);lp.frequency.setTargetAtTime(f*1.3,t+Math.max(d,at+.02),rel/3);
    for(const [ty,det] of [['sawtooth',-3],['square',4]]){const o=osc(S,ty,f,t,end,det);o.detune.setValueAtTime(det-35,t);o.detune.linearRampToValueAtTime(det,t+.04);if(vb)vb.connect(o.detune);o.connect(lp);}
    lp.connect(pk);pk.connect(g);g.connect(bus);env(g.gain,t,at,.06*(.35+.65*v),.8,d,rel);},
  /* a reed: saw and a softer square through a throaty peak, breath in it and a wide vibrato */
  sax(S,t,d,m,v,a,bus){const c=S.ctx,f=mtof(m),short=a===2,at=short?.02:.05,rel=short?.07:.15,end=t+d+rel+.1,g=c.createGain(),lp=filt(S,'lowpass',Math.min(6000,f*(2.5+3*v)),1.6),pk=filt(S,'peaking',m>=60?1100:800,2),vb=!short&&d>.3?vib(S,'sax'):null;
    pk.gain.value=7;const o=osc(S,'sawtooth',f,t,end,-2),o2=osc(S,'square',f,t,end,3),sq=c.createGain();sq.gain.value=.5;if(vb){vb.connect(o.detune);vb.connect(o2.detune);}o.connect(lp);o2.connect(sq);sq.connect(lp);
    const br=c.createGain(),bb=filt(S,'bandpass',Math.min(8000,f*2.2),1.2);noise(S,t,end).connect(bb);bb.connect(br);br.gain.value=.12;br.connect(lp);
    lp.connect(pk);pk.connect(g);g.connect(bus);env(g.gain,t,at,.05*(.35+.65*v),.85,d,rel);},
  /* plucked by quills: two stops, the second an octave up, bright and soon gone */
  harpsi(S,t,d,m,v,a,bus){const c=S.ctx,f=mtof(m),ring=Math.min(Math.max(d,.3)+.5,1.6),g=c.createGain(),hp=filt(S,'highpass',Math.max(80,f*.7),.5),pk=filt(S,'peaking',Math.min(6000,f*4),1);pk.gain.value=6;
    const strs=[[m,1]];if(m+12<110)strs.push([m+12,.35]);
    for(const [mm,amp] of strs){const p=pluck(c,mm),src=c.createBufferSource(),sg=c.createGain();src.buffer=p.b;src.playbackRate.value=p.rate;sg.gain.value=amp;src.connect(sg);sg.connect(hp);src.start(t);src.stop(t+ring+.15);S.keep(src);}
    hp.connect(pk);pk.connect(g);g.gain.setValueAtTime(.3*(.5+.5*v),t);g.gain.setTargetAtTime(0,t+ring-.15,.05);g.connect(bus);},
  /* a wooden bar: the note, its tuned overtone two octaves up, the mallet's knock */
  marimba(S,t,d,m,v,a,bus){const c=S.ctx,f=mtof(m),tau=clamp(.9-(m-48)*.012,.18,.9),g=c.createGain();g.gain.value=.16*(.35+.65*v);g.connect(bus);
    [[1,1,tau],[3.9,.18,tau*.25],[10,.05,tau*.08]].forEach(([r,amp,dec])=>{if(f*r>16000)return;const o=osc(S,'sine',f*r,t,t+dec*5+.05),ag=c.createGain();ag.gain.setValueAtTime(0.0001,t);ag.gain.linearRampToValueAtTime(amp,t+.003);ag.gain.setTargetAtTime(0,t+.003,dec);o.connect(ag);ag.connect(g);});
    const mg=c.createGain(),mb=filt(S,'bandpass',Math.min(5000,f*2),1.5);noise(S,t,t+.03).connect(mb);mb.connect(mg);mg.gain.setValueAtTime(.08*v,t);mg.gain.setTargetAtTime(0,t,.006);mg.connect(g);},
  /* a hammered pan: near-harmonic partials, a bright ping settling into a ring */
  steeldr(S,t,d,m,v,a,bus){const c=S.ctx,f=mtof(m),tau=clamp(1.6-(m-55)*.02,.5,1.6),g=c.createGain();g.gain.value=.12*(.35+.65*v);g.connect(bus);
    [[1,1,tau],[2.005,.5,tau*.6],[3.01,.22,tau*.35],[4.02,.08,tau*.2]].forEach(([r,amp,dec])=>{if(f*r>16000)return;const o=osc(S,'sine',f*r,t,t+dec*5+.06),ag=c.createGain();ag.gain.setValueAtTime(0.0001,t);ag.gain.linearRampToValueAtTime(amp,t+.006);ag.gain.setTargetAtTime(amp*.6,t+.006,.04);ag.gain.setTargetAtTime(0,t+.05,dec);o.connect(ag);ag.connect(g);});},
  /* a plucked string over a drumhead: bright, twangy, short */
  banjo(S,t,d,m,v,a,bus){const c=S.ctx,p=pluck(c,m),src=c.createBufferSource(),f=mtof(m);src.buffer=p.b;src.playbackRate.value=p.rate;
    const ring=Math.min(Math.max(d,.25)+.3,.9),g=c.createGain(),hp=filt(S,'highpass',Math.max(150,f*.9),.6),pk=filt(S,'peaking',2600,2.5),lp=filt(S,'lowpass',Math.min(10000,f*(6+6*v)),.4);pk.gain.value=9;
    g.gain.setValueAtTime(.4*(.35+.65*v),t);g.gain.setTargetAtTime(0,t,ring/3.2);src.connect(hp);hp.connect(pk);pk.connect(lp);lp.connect(g);g.connect(bus);src.start(t);src.stop(t+ring+.15);S.keep(src);},
  /* paired strings a hair apart; a long note is a tremolo of quick plucks */
  mandolin(S,t,d,m,v,a,bus){const c=S.ctx,f=mtof(m),p=pluck(c,m),g=c.createGain(),hp=filt(S,'highpass',Math.max(120,f*.8),.5),pk=filt(S,'peaking',2000,1.5),lp=filt(S,'lowpass',Math.min(9000,f*(5+5*v)),.4);pk.gain.value=5;
    hp.connect(pk);pk.connect(lp);lp.connect(g);g.connect(bus);g.gain.value=.3*(.35+.65*v);
    const step=.075,n=(a===0||a===1)&&d>.45?Math.min(24,Math.floor(d/step)):1;
    for(let k=0;k<n;k++){const at=t+k*step,ring=k===n-1?Math.min(Math.max(d-k*step,.2)+.35,1.3):step*1.6,amp=n>1?(k%2?.35:.5):.6;
      for(const r of [1,1.0035]){const src=c.createBufferSource(),sg=c.createGain();src.buffer=p.b;src.playbackRate.value=p.rate*r;sg.gain.setValueAtTime(amp,at);sg.gain.setTargetAtTime(0,at+ring-.05,.03);src.connect(sg);sg.connect(hp);src.start(at);src.stop(at+ring+.1);S.keep(src);}}},
  /* a buzzing bridge: the pluck driven into a soft clip and bright peaks, sliding up onto the note; held notes (a 1) are the drone */
  sitar(S,t,d,m,v,a,bus){const c=S.ctx,f=mtof(m),g=c.createGain(),pk=filt(S,'peaking',Math.min(6000,f*6),4),lp=filt(S,'lowpass',7500,.5);pk.gain.value=9;pk.connect(lp);lp.connect(g);g.connect(bus);
    if(a===1){const rel=.35,end=t+d+rel+.1,bp=filt(S,'bandpass',f*2,1.4);bp.frequency.setValueAtTime(f*1.5,t);bp.frequency.linearRampToValueAtTime(Math.min(9000,f*7),t+Math.max(d,.3));
      for(const det of [-5,5])osc(S,'sawtooth',f,t,end,det).connect(bp);bp.connect(pk);env(g.gain,t,.06,.05*(.5+.5*v),1,d,rel);return;}
    const p=pluck(c,m),src=c.createBufferSource(),pre=c.createGain(),ws=c.createWaveShaper(),ring=Math.min(Math.max(d,.4)+.8,2);src.buffer=p.b;
    src.playbackRate.setValueAtTime(p.rate*.972,t);src.playbackRate.linearRampToValueAtTime(p.rate,t+.07);
    ws.curve=dist();pre.gain.value=1.6;src.connect(pre);pre.connect(ws);ws.connect(pk);
    g.gain.setValueAtTime(.16*(.35+.65*v),t);g.gain.setTargetAtTime(0,t+ring-.2,.07);src.start(t);src.stop(t+ring+.15);S.keep(src);},
  /* a long zither plucked with a nail: a click, a warm body, the brightness fading */
  koto(S,t,d,m,v,a,bus){const c=S.ctx,p=pluck(c,m),src=c.createBufferSource(),f=mtof(m);src.buffer=p.b;src.playbackRate.value=p.rate;
    const ring=Math.min(Math.max(d,.4)+.9,2),g=c.createGain(),pk=filt(S,'peaking',Math.min(4000,f*2.5),1.2),lp=filt(S,'lowpass',Math.min(8000,f*(3+5*v)),.6);pk.gain.value=5;
    lp.frequency.setTargetAtTime(Math.min(3000,f*2),t+.02,.4);
    g.gain.setValueAtTime(.38*(.35+.65*v),t);g.gain.setTargetAtTime(0,t+ring-.2,.08);src.connect(pk);pk.connect(lp);lp.connect(g);g.connect(bus);src.start(t);src.stop(t+ring+.15);S.keep(src);
    const nc=c.createGain(),nb=filt(S,'highpass',3000,.7);noise(S,t,t+.02).connect(nb);nb.connect(nc);nc.gain.setValueAtTime(.06*v,t);nc.gain.setTargetAtTime(0,t,.004);nc.connect(bus);},
  /* a breathy pipe: a pure tone, a lot of air and a chiff at the start */
  panflute(S,t,d,m,v,a,bus){const c=S.ctx,f=mtof(m),rel=.12,end=t+d+rel+.1,g=c.createGain(),vb=d>.4?vib(S,'panflute'):null;
    const o=osc(S,'sine',f,t,end),o3=osc(S,'sine',f*3,t,end),g3=c.createGain();g3.gain.value=.06;if(vb)vb.connect(o.detune);o.connect(g);o3.connect(g3);g3.connect(g);
    const br=c.createGain(),bb=filt(S,'bandpass',Math.min(9000,f),2.5);noise(S,t,end).connect(bb);bb.connect(br);br.gain.value=.55;br.connect(g);
    const ch=c.createGain(),cb=filt(S,'bandpass',Math.min(9000,f*2),1);noise(S,t,t+.08).connect(cb);cb.connect(ch);ch.gain.setValueAtTime(.4,t);ch.gain.setTargetAtTime(0,t+.01,.02);ch.connect(g);
    g.connect(bus);const pk=.1*(.35+.65*v);g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(pk*1.25,t+.04);g.gain.setTargetAtTime(pk,t+.04,.08);g.gain.setTargetAtTime(0,t+Math.max(d,.06),rel/3);},
  /* the great drum (36), deep and long, and the small one (47) */
  taiko(S,t,d,k,v,a,bus){const c=S.ctx,g=c.createGain(),big=k!==47,f0=big?62:150;g.connect(bus);
    const o=osc(S,'sine',f0*1.5,t,t+(big?1.8:.6));o.frequency.setValueAtTime(f0*1.5,t);o.frequency.exponentialRampToValueAtTime(f0,t+(big?.06:.03));o.connect(g);
    g.gain.setValueAtTime((big?1:.7)*v,t);g.gain.setTargetAtTime(0,t+.01,big?.35:.12);
    const o2=osc(S,'sine',f0*2.3,t,t+.4),g2=c.createGain();g2.gain.setValueAtTime(.3*v,t);g2.gain.setTargetAtTime(0,t,.06);o2.connect(g2);g2.connect(bus);
    const ng=c.createGain(),lp=filt(S,'lowpass',big?900:2200,.8);noise(S,t,t+.15).connect(lp);lp.connect(ng);ng.gain.setValueAtTime((big?.45:.3)*v,t);ng.gain.setTargetAtTime(0,t,big?.03:.015);ng.connect(bus);},
  /* a few hands not quite together */
  claps(S,t,d,k,v,a,bus){const c=S.ctx,g=c.createGain(),bp=filt(S,'bandpass',1100,1.1),hp=filt(S,'highpass',600,.7),ng=c.createGain();noise(S,t,t+.4).connect(hp);hp.connect(bp);bp.connect(ng);ng.connect(g);g.connect(bus);g.gain.value=1;
    [0,.009,.019,.03].forEach((o,j)=>{ng.gain.setValueAtTime(.6*v,t+o);ng.gain.setTargetAtTime(0,t+o,j===3?.1:.005);});},
  /* the square of an old games console, its pulse narrowed; a triangle in the bass */
  chip(S,t,d,m,v,a,bus){const c=S.ctx,f=mtof(m),short=a===2||a===3,rel=.02,end=t+d+rel+.05,g=c.createGain(),tri=m<52;
    const o=osc(S,tri?'triangle':wave(c,'pulse'),f,t,end);if(a===0&&d>.35&&!tri)vib(S,'chip').connect(o.detune);
    o.connect(g);g.connect(bus);const lv=(tri?.12:.045)*(.5+.5*v);
    g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(lv,t+.004);if(short)g.gain.setTargetAtTime(lv*.4,t+.004,.08);g.gain.setTargetAtTime(0,t+Math.max(d*(short?.8:.95),.03),rel/3);}
};

/* the notes of an arrangement in seconds, in order, each with a hair of human timing */
function events(a){if(a._ev)return a._ev;const ev=[];
  for(const [i,tr] of Object.entries(a.tracks))tr.forEach((x,j)=>{const hum=((h32(i+':'+j)%1000)/1000-.5)*(PERC.includes(i)?.006:.014);
    const s=Math.max(0,secAt(a,x[0])+hum),e=secAt(a,x[0]+x[1]);ev.push({s,e:Math.max(s+.03,e),i,m:x[2],v:x[3],a:x[4]});});
  ev.sort((p,q)=>p.s-q.s);return a._ev=ev;}

/* ── a performance: one at a time ── */
function Sess(a,ctx,from,opts){
  setup(ctx);this.a=a;this.ctx=ctx;this.opts=opts||{};this.src=new Set();this.vib={};this.done=false;
  this.t0=ctx.currentTime+.08-from;this.from=from;
  this.g=ctx.createGain();this.g.gain.value=1;this.g.connect(P.dry);this.wet=ctx.createGain();this.wet.gain.value=1;this.wet.connect(P.rev);
  this.lfo=ctx.createOscillator();this.lfo.frequency.value=5.2;this.lfo.start();
  /* each lane at its level and place, the player's mix (opts.mx) over the orchestra's own; solo: one lane alone */
  this.bus={};this.pan={};for(const i of Object.keys(a.tracks)){const sd=(MIX[i]||[1,0,.2])[2],b=ctx.createGain();b.gain.value=mixLv(i,this.opts.mx,this.opts.solo);
    let out=b;if(ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=mixPan(i,this.opts.mx);b.connect(p);out=p;this.pan[i]=p;}
    out.connect(this.g);const s=ctx.createGain();s.gain.value=sd;out.connect(s);s.connect(this.wet);this.bus[i]=b;}
  this.ev=events(a);this.i=0;while(this.i<this.ev.length&&this.ev[this.i].e<=from)this.i++;
  /* offline (an OfflineAudioContext, for tests): everything is scheduled at once */
  if(this.opts.offline){this.pump(Infinity);return;}
  this.pump();this.timer=setInterval(()=>this.pump(),120);
}
/* the mixer moved while it plays: levels and places glide there */
Sess.prototype.mix=function(mx,solo){this.opts.mx=mx;this.opts.solo=solo;const t=this.ctx.currentTime;
  for(const i of Object.keys(this.bus)){try{this.bus[i].gain.setTargetAtTime(mixLv(i,mx,solo),t,.03);}catch(e){}if(this.pan[i])try{this.pan[i].pan.setTargetAtTime(mixPan(i,mx),t,.03);}catch(e){}}};
Sess.prototype.keep=function(n){this.src.add(n);n.onended=()=>{this.src.delete(n);try{n.disconnect();}catch(e){}};};
Sess.prototype.pos=function(){return clamp(this.ctx.currentTime-this.t0,0,this.a.sec);};
Sess.prototype.pump=function(all){if(this.done)return;const now=this.ctx.currentTime,hz=all||now+1.1;
  while(this.i<this.ev.length&&this.t0+this.ev[this.i].s<hz){const x=this.ev[this.i++];let at=this.t0+x.s,dur=x.e-x.s;
    if(at<now){const late=now-at;if(late>.12&&x.a!==1&&x.a!==0)continue;at=now+.02;dur-=late;if(dur<.06)continue;}
    try{V[x.i](this,at,dur,x.m,x.v,x.a,this.bus[x.i]);}catch(e){}}
  if(!all&&this.i>=this.ev.length&&now>this.t0+this.a.sec){this.stop();if(this.opts.onEnd)try{this.opts.onEnd();}catch(e){}}};
Sess.prototype.stop=function(){if(this.done)return;this.done=true;clearInterval(this.timer);const t=this.ctx.currentTime;
  try{this.g.gain.setTargetAtTime(0,t,.03);this.wet.gain.setTargetAtTime(0,t,.05);}catch(e){}
  setTimeout(()=>{for(const n of this.src){try{n.stop();}catch(e){}try{n.disconnect();}catch(e){}}this.src.clear();
    try{this.lfo.stop();this.lfo.disconnect();}catch(e){}for(const v of Object.values(this.vib))try{v.disconnect();}catch(e){}for(const b of Object.values(this.bus))try{b.disconnect();}catch(e){}
    try{this.g.disconnect();this.wet.disconnect();}catch(e){}},220);
  if(P.sess===this)P.sess=null;};

/* play an arrangement from a second (from), on a context made after a click; whatever played before stops */
function play(a,ctx,opts){stop();if(!a||!ctx)return null;const o=opts||{};const s=new Sess(a,ctx,clamp(+o.from||0,0,Math.max(0,a.sec-.5)),o);P.sess=s;return s;}
function stop(){if(P.sess){const s=P.sess;P.sess=null;s.stop();}}
/* one note of an arrangement's melody instrument, heard alone (the Studio, when a note is moved) */
function note(a,m,ctx,opts){if(!a||!ctx||!(m>=0&&m<128))return null;const d=Math.round(TPB*1.5);
  const b={bpm:a.bpm,rit:{t0:4*TPB,t1:4*TPB+1,a:0},tracks:{[a.lead]:[[0,d,m,.85,0]]},lead:a.lead,endT:2*TPB,finT:2*TPB};b.sec=secAt(b,d)+.7;return play(b,ctx,opts);}
/* the playing arrangement's mix, changed as it plays */
function mix(mx,solo){if(P.sess)P.sess.mix(mx||null,solo||null);}
function volume(v){P.vol=clamp(+v,0,1.2);if(P.out)try{P.out.gain.setTargetAtTime(P.vol,P.ctx.currentTime,.05);}catch(e){}}

const API={VERSION,TPB,STYLES,CLUB_STYLES,MOODS,INSTS,CLUB_INSTS,PERC,DURS,CLUB_DURS,NAMES,MV_MAX,MV_STEP,MV_T,norm,moves,compose,secAt,tickAt,soundingAt,energy,play,stop,volume,note,
  METRES,FM_KEYS,FM_MAX,SX_KEYS,MX_LV,MIX,V2_STY,V2_MOOD,V2_INS,V2_DURS,need,form,sits,mixOf,mix,mixLv,mixPan,
  playing:()=>P.sess,_MT:MT,_metred:metred,events,_pexp:pexp,_psin:psin,_h32:h32,_rng:rng,_ST:ST,_RH:RH,_rhTicks:rhTicks,_PROG:PROG,_XPROG:XPROG,_YPROG:YPROG,_CH:CH,_DR:DR,_KIT:KIT,_V:V};
root.EdictumAnthem=API;
if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof self!=='undefined'?self:globalThis);
