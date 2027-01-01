/*@eager: the cleaners of a nation's save drop a shield, charge, pattern, coin face or portrait piece they do not know, so the pack's must be known before the first nation is read*/
/* ───────── the State Banquet Pack: thirty-two pieces for the table and the kitchen, €1.99 (29 December 2026; docs/shop.md › The State Banquet Pack) ─────────
   The owner chose the theme from a list ("Do the State Banquet, 1,99 too"), saw every piece on a design sheet and said "Build it
   as drawn and release it". The head cook is a goose, which is why goose is never on the menu. The pieces and where they live:
     the arms    sh-platter, the good dish with its printed rim; c-headcook, the goose with its ladle and an edict on a tray
     the flag    e-cloche, fp-placeset, f-royalicing (the flag as a celebration cake)
     the banner  p-tablesilver
     the map     pn-statecake, te-waffle, tb-piecrust, hx-pistachio, pl-dish (the poster as a dish on the good platter)
     the name    t-secondhelping, cd-longtable (CSS), s-gravy, a-hotchoc (CSS), m-specials (CSS)
     passport    in-sayno, ps-friedegg (0530)
     letters     lp-i-fare, ls-sq-tart, lg-sq-crumbs, lm-trolley
     money       cn-pretzel, cm-chocfoil, cs-bitten
     portraits   rp-chefhat (headwear 45) and rp-napkin (detail 35)
     newer parts np-eclair (CSS), mo-cheesemine, pb-lobsterking (functions/parpari-core.js)
     an office and an anthem style: of-kitchen (src/office/decor.json, 1130) and an-tablemusic (src/anthem.js, 1140)
   What must be there the moment a nation is drawn is here, made from numbers with the Floating World Pack's kit (FWK) and the
   pack's own (SQK). The large pictures are the lazy page game/lazy/sqart.js, asked for the first time one is about to show
   (sqArt); until then each has a plain stand-in. Words in the menu's letters are outlines, not a font */
const SQK=(()=>{
  const {q,uid,P,L,C,G,R,lg,rg,round,ln,el,cr,along,keep,mould,cast,rnd}=FWK;
  const B = { ink: '#2b1733', cream: '#fff6e4', ice: '#fffdf6', pis: '#dcebcd', pis2: '#bfd9ab', pisd: '#7fa86f', ras: '#b31f4f', rasd: '#7d1238', rasl: '#ef7f9b', pink: '#f9c6cf', cop: '#c9683a', copl: '#f4b088', copd: '#86371c', cru: '#e2a24c', crul: '#f9d58f', crud: '#a96422', crub: '#7a4214', cus: '#f8d568', cusl: '#fdeaa6', cusd: '#d9a126', blu: '#2d56a5', blul: '#9db9e6', blud: '#1b3570', lob: '#d9432c', lobd: '#9c2415', lobl: '#f58a6a', grn: '#3f7d4e', grnd: '#24523a', mint: '#9fd0b3', sil: '#cdd6de', sild: '#7f8d9c', sill: '#f3f7fa', cho: '#5b2f22', chod: '#3a1a14', chol: '#8e553d', org: '#f08a24', orgd: '#b85a10', gold: '#d9a441' };
  const st = (w = 2, c = B.ink) => `stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const clip = (id, d, body) => `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${body}</g>`;
  /* ── the Goose, 200 × 284, facing left: the head cook, which is why goose is never on the menu ──
  full: in its colours; else in two, c the bird and d its lines */
  const GH = 'M55,63C57,52 69,47 81,51C93,55 98,67 96,80C94,94 90,104 91,117C92,130 102,140 116,148L62,176C54,152 55,130 61,112C64,101 63,93 58,86C53,79 52,71 55,63Z';
  const GB = 'M60,134C44,148 36,172 38,196C41,224 64,242 98,243C130,244 156,230 166,206C171,192 182,180 199,166C195,164 190,164 185,165C189,161 191,157 192,152C187,152 182,154 178,157C179,153 179,150 178,146C170,150 162,157 152,158C138,152 122,138 102,130C88,126 70,127 60,134Z';
  const AP = 'M57,155C68,162 90,161 103,151C112,172 122,204 116,240C92,247 58,238 45,216C35,198 44,170 57,155Z';
  const TOQ = 'M51,46C36,43 30,25 44,17C47,3 66,-3 77,5C89,-5 109,3 107,18C119,26 113,43 96,43C83,35 64,37 51,46Z', BANDT = 'M54,61C53,55 52,50 51,45C62,35 84,33 96,42C96,47 96,52 95,58C84,48 66,50 54,61Z';
  const BILL = 'M57,63C47,62 33,67 20,75C16,78 18,83 24,83C27,83 29,82.5 32,82.5C40,83 49,86 58,85C61,78 61,69 57,63Z';
  const FOOT = 'M-4,-3L-27,9C-31,12 -28,16 -23,15L-14,13.5L-9,17L-2,13.5L6,15C10,14 8,9 6,6L4,-3Z';
  function goose({ c = '#fff', d = B.ink, full = false, sw = 2.6, tray = true, ladle = true, wing = true, legs = true, hat = true, apron = true, scarf = true, eye = 'open', load = 'edict', push = false } = {}) {
  const id = uid('gs'), s = st(full ? sw * .85 : sw, d), W = full ? B.ice : c, sh = '#dfe3ee', bl = full ? B.org : c, w = full ? sw * .85 : sw;
  const foot = (x, y) => G(`translate(${x} ${y})`, P('M-4,-24H4V0H-4Z', bl, s) + P(FOOT, bl, s) + ln('M-1,2L-13,12M1,2L-2,12', full ? B.orgd : d, w * .6));
  const lad = ladle ? ln('M166,190V56', d, w * 2 + 4) + ln('M166,190V56', full ? B.sil : c, 4) + P('M145,40C145,64 187,64 187,40C187,39 145,39 145,40Z', full ? B.sil : c, s) + el(166, 40, 21, 6, full ? '#8a3b1c' : d, s) + (full ? ln('M151,48C154,54 159,57 164,58', B.sill, 2.4) + P('M150,39C156,36 176,36 182,39C176,43 156,43 150,39Z', '#a9522a') + P('M184,45C187,48 189,54 186,57C183,59 180,56 181,52Z', '#a9522a', st(w * .7)) : '') : '';
  const wingR = push ? P('M108,146C128,150 138,168 126,180C104,192 62,190 34,183C24,186 12,183 9,177C3,176 2,169 7,167C4,162 8,157 13,159C14,153 22,152 27,156C52,161 86,156 108,146Z', W, s) + ln('M9,177C14,178 20,177 25,175M7,167C13,168 19,168 24,167M126,180C122,174 122,168 126,164M104,186C102,181 103,176 107,172', d, w * .7) : wing ? P('M104,158C120,152 138,156 146,150C151,143 150,132 153,121C156,112 165,110 170,115C176,112 181,118 179,125C184,128 183,136 179,140C178,156 172,168 162,176C158,183 151,185 146,184C140,190 131,190 126,186C119,189 110,186 107,180C100,174 98,163 104,158Z', W, s) + ln('M153,127C160,123 167,122 175,123M153,137C161,133 170,133 179,136', d, w * .75) + ln('M146,184C143,178 144,172 148,168M126,186C124,180 126,174 130,170M107,180C108,175 111,171 115,169', d, w * .7) + (full ? P('M108,178C124,186 150,180 166,164C160,176 146,184 126,184C118,186 110,184 108,178Z', sh) : '') : '';
  const paper = load === 'edict' ? G('translate(24 116) rotate(-7)', P('M-19,-30H19V26H-19Z', full ? B.cream : c, s) + ln('M-12,-20H12M-12,-11H12M-12,-2H6', d, w * .72) + C(8, 13, 7, full ? B.ras : d, full ? st(w * .6) : '') + (full ? C(6.5, 11.5, 2, B.rasl) : '')) : load === 'cloche' ? G('translate(23 144)', P('M-26,0C-26,-34 26,-34 26,0Z', full ? B.sil : c, s) + C(0, -28, 4, full ? B.sil : c, s) + ln('M-18,-7C-17,-17 -10,-22 -4,-23', full ? '#fff' : d, w * .9)) : '';
  const wingL = push ? '' : tray ? paper + P('M-9,144H56C54,151 46,154 36,154H11C1,154 -7,151 -9,144Z', full ? B.sil : c, s) + (full ? ln('M-3,147.5H40', '#fff', 1.7) : '') + P('M64,150C50,150 42,154 34,154C24,154 14,152 11,157C9,161 13,163 17,163C13,165 14,170 19,170C17,173 20,177 25,176C38,184 56,186 74,182L76,150Z', W, s) + ln('M17,163C22,163 27,162 31,161M19,170C25,170 30,168 34,166', d, w * .7) : '';
  const stripes = Array.from({ length: 9 }, (_, i) => `M${36 + i * 11},140C${32 + i * 11.5},175 ${34 + i * 11.5},215 ${40 + i * 10},250`).join('');
  const ap = apron ? P(AP, full ? B.cream : c, s) + clip(id + 'a', AP, full ? ln(stripes, B.blu, 4.6) + P('M116,240C104,243 100,230 104,205C107,184 104,168 100,158L112,150L130,244Z', B.blud, 'opacity=".22"') : '') + ln('M60,157L64,134M100,154L96,130', d, w * 2.6) + ln('M60,157L64,134M100,154L96,130', full ? B.blu : c, w * .9) + ln(AP, d, w) + P('M62,196C72,200 90,200 99,196C100,206 99,214 97,220C86,224 72,223 64,219C62,212 61,204 62,196Z', full ? B.cream : d, s) + G('translate(80 199) rotate(9)', P('M-6,-14H6V2H-6Z', full ? B.ice : c, st(w * .8, d)) + ln('M-2.5,-9.5H2.5M-2.5,-5.5H2.5', d, w * .55)) + P('M61,196C72,200.5 90,200.5 99.5,196L99,203C88,207 72,207 62,203Z', full ? B.blu : c, st(w * .8, d)) : '';
  const sc = scarf ? P('M58,121C66,129 84,128 92,118C95,122 96,127 95,131C84,140 66,141 57,134C55,130 56,125 58,121Z', full ? B.ras : d, s) + P('M66,132C62,138 56,146 47,150C50,155 58,157 63,154C64,158 68,161 73,160C76,151 76,141 75,134Z', full ? B.ras : d, s) + el(70, 133, 6, 5, full ? B.ras : d, s) + ln('M65,138C63,144 60,150 57,153M71,139C71,146 71,152 71,156', full ? B.rasd : c, w * .55) + (full ? [[63, 126], [73, 128], [83, 126], [89, 123]].map(([x, y]) => C(x, y, 1.3, B.pink)).join('') : '') : '';
  const ey = eye === 'shut' ? ln('M67,71Q73,76 79,70', d, w * 1.05) : C(73, 70, full ? 4.6 : 4.8, d) + C(71.5, 68.3, 1.6, '#fff') + (full ? ln('M66.5,64.5C70,61.5 76,61.5 80,65', d, w * .9) : '');
  const head = P(GH, W, s) + clip(id + 'h', GH, full ? P('M96,80C94,94 90,104 91,117C92,130 102,140 116,148L98,160C84,146 80,124 84,104C87,92 88,80 82,68Z', sh) : '') + ln(GH, d, w) + P(BILL, bl, s) + ln('M21,78.5C32,76.5 45,77 58,79', d, w * .75) + P('M41,69C44,67.5 47,67.5 49,69C47,71 43,71.5 41,69Z', d) + (full ? ln('M30,72C36,69 41,67.5 46,66.5', '#ffd08a', 1.7) + el(83, 80, 5, 3.4, B.pink, 'opacity=".9"') : '') + ey;
  const tq = hat ? P(TOQ, full ? '#fff' : c, s) + (full ? P('M107,18C119,26 113,43 96,43C90,39 84,38 78,38C92,34 104,30 107,18Z', sh) : '') + ln('M58,40C55,34 54,28 56,22M70,36C68,29 68,22 70,15M83,36C84,30 86,24 90,20M94,39C97,35 100,31 102,30', d, w * .62) + P(BANDT, full ? '#fff' : c, s) : '';
  const body = P(GB, W, s) + clip(id + 'b', GB, full ? P('M60,240C100,250 150,240 172,200C182,184 196,170 204,164L200,250H60Z', sh) + ln('M128,224C140,222 150,215 156,206M120,234C130,234 140,230 146,226M150,170C158,176 166,176 174,172M160,166C168,168 176,168 184,166', '#b9c0d2', 2) : ln('M150,172C158,177 166,177 174,172', d, w * .7)) + ln(GB, d, w);
  return (legs ? foot(82, 264) + foot(112, 262) : '') + wingL + head + body + ap + lad + sc + wingR + tq;
  }
  const gooseAt = (x, y, s, o = {}, rot = 0, flip = 1) => G(`translate(${q(x)} ${q(y)}) rotate(${rot}) scale(${q(s * flip)} ${s}) translate(-100 -140)`, goose(o));
  /* ── cutlery, upright, 100 high, its middle at x 0 ── */
  const FORK = 'M-9.5,2C-9.5,-.6 -6.5,-.6 -6.5,2V23H-4.2V2C-4.2,-.6 -1.3,-.6 -1.3,2V23H1.3V2C1.3,-.6 4.2,-.6 4.2,2V23H6.5V2C6.5,-.6 9.5,-.6 9.5,2V27C9.5,36 4,40 3,47C2.6,61 4.6,78 5.6,91C6.2,101 -6.2,101 -5.6,91C-4.6,78 -2.6,61 -3,47C-4,40 -9.5,36 -9.5,27Z', KNIFE = 'M-5,0C4,4 7.5,18 7.5,34V53H-3.5C-3.5,46 -5,20 -5,0ZM-3.4,55.5H6.8C6.9,66 7.8,80 8.1,91C8.4,101 -5,101 -4.6,91C-4.2,80 -3.5,66 -3.4,55.5Z', SPOON = 'M0,0C7,0 10.8,9 10.8,18C10.8,28 5,35 3,42C2.6,58 4.6,78 5.6,91C6.2,101 -6.2,101 -5.6,91C-4.6,78 -2.6,58 -3,42C-5,35 -10.8,28 -10.8,18C-10.8,9 -7,0 0,0Z';
  /* ── 3. the Cloche, an emblem in one colour (200 × 160): a covered dish with a corner of an edict sticking out ── */
  function cloche({ c = '#fff', d = B.ink, sw = 4, paper = true, full = false } = {}) { const s = st(sw, d), F = full ? B.sil : c; return P('M92,30C92,26 90,24 90,19C90,13 94,9 100,9C106,9 110,13 110,19C110,24 108,26 108,30Z', F, s) + P('M22,122C22,66 54,29 100,29C146,29 178,66 178,122Z', F, s) + ln('M38,108C40,78 56,55 80,46', full ? '#fff' : d, sw * 1.35) + ln('M90,42.5L94,41.8', full ? '#fff' : d, sw * 1.35) + (full ? P('M178,122C178,80 160,50 130,36C152,62 158,92 154,122Z', '#8fa0b2', 'opacity=".5"') + ln('M22,122C22,66 54,29 100,29C146,29 178,66 178,122Z', d, sw) : '') + P('M30,112H170V122H30Z', F, s) + P('M6,122H194C195,134 184,142 168,142H32C16,142 5,134 6,122Z', F, s) + ln('M26,131H112', full ? '#fff' : d, sw * .7) + (paper ? P('M128,116H164C165,128 167,140 171,154C157,151 146,157 134,154C133,140 131,128 128,116Z', full ? B.cream : c, s) + ln('M137,125.5H157M138.5,133.5H152', d, sw * .7) + C(159, 143, 5, full ? B.ras : d) : ''); }
  const clocheAt = (x, y, s, o = {}, rot = 0) => G(`translate(${q(x)} ${q(y)}) rotate(${rot}) scale(${s}) translate(-100 -78)`, cloche(o));
  /* icing: a shell from the piping bag, a rosette with a cherry */
  const shell = (x, y, a, s = 1, c = '#fffdf6', sh = '#e6cfd6') => G(`translate(${q(x)} ${q(y)}) rotate(${q(a)}) scale(${s})`, P('M-9,0C-9,-7 -3,-9 2,-7C7,-5 11,-2 13,1C9,5 4,7 -1,7C-6,7 -9,5 -9,0Z', c, st(1.5 / s)) + ln('M-5,4C-6,0 -4,-4 0,-5M-1,5C-2,1 1,-3 5,-3M4,4C4,1 6,-1 9,-.5', sh, 1.5 / s));
  const rosette = (x, y, s = 1, c = '#fffdf6', sh = '#e6cfd6', cherry = true) => G(`translate(${q(x)} ${q(y)}) scale(${s})`, P(Array.from({ length: 9 }, (_, i) => { const a = i / 9 * 2 * Math.PI, b = (i + 1) / 9 * 2 * Math.PI, p = t => [q(13 * Math.cos(t)), q(13 * Math.sin(t))]; return `${i ? '' : 'M' + p(a)}A5.2,5.2 0 0 1 ${p(b)}`; }).join('') + 'Z', c, st(1.6 / s)) + ln('M9,2C8,8 0,11 -5,8C-11,5 -10,-4 -5,-7C0,-10 7,-7 7,-2C7,3 1,6 -2,3', sh, 1.9 / s) + (cherry ? C(0, -1.5, 6.4, B.lob, st(1.5 / s)) + C(-2, -3.5, 1.7, '#ffc4b5') + ln('M1,-7.5C2,-13 6,-16 10,-17', B.grnd, 1.7 / s) : ''));
  return {q,uid,P,L,C,G,R,lg,rg,round,ln,el,cr,along,keep,mould,cast,rnd,B,st,clip,goose,gooseAt,FORK,KNIFE,SPOON,cloche,clocheAt,shell,rosette};
})();

/* ── the large pictures: a lazy page of the pack's own, as the Floating World Pack's (fwArt) ── */
LZ_API.sqart=()=>({SQK,sqTable,sqIcing});
const SQ_ART={ask:false};
function sqArt(){
  try{const m=LZ.mods.sqart;if(m)return m;
    if(!SQ_ART.ask&&!LZ.bad.sqart){SQ_ART.ask=true;lzLoad('sqart').then(sqCome,()=>{SQ_ART.ask=false;});}
  }catch(e){}
  return null;
}
function sqCome(){
  const m=LZ.mods.sqart;if(!m)return;SHOP_PIN['pn-statecake']=m.pin('pn-statecake')||SHOP_PIN['pn-statecake'];
  try{const el=document.createElement('style');el.id='sq-art';el.textContent=':root{'+[['table','card','table'],['tart','wax','tart'],['post','post','trolley'],...['board','title','bell','cook','ledge','head','frame','drop','cord'].map(k=>[k,'paper',k])].map(([v,k,id])=>`--sq-${v}:url("${pkUrl(k,id)}")`).join(';')+'}';document.head.appendChild(el);}catch(e){}
  try{for(const e of document.querySelectorAll('path[data-sq]'))e.setAttribute('d',m.say(e.dataset.sq));}catch(e){}
  try{redrawMaps();}catch(e){}try{spRedraw();}catch(e){}
}
/* words that come with the pictures: a path that waits for its words says which (data-sq), and sqCome fills it */
const sqSay=k=>{const m=sqArt();return m?m.say(k):'M0,0';},sqWord=(k,c,x,y,s,a)=>`<path data-sq="${k}" d="${sqSay(k)}" fill="${c}" transform="translate(${x} ${y}) scale(${s})"${a?' '+a:''}/>`;

/* ── 1. the Dinner Platter, a shield: the good white china with its printed rim, the field its well. The rim is drawn over the
   field, so charges and a bordure keep inside it ── */
const SQ_PLAT='M27,2.5H73C77.5,2.5 80,3.7 83,7L93.5,19C96.5,22.5 97.5,25.5 97.5,30V90C97.5,94.5 96.5,97.5 93.5,101L83,113C80,116.3 77.5,117.5 73,117.5H27C22.5,117.5 20,116.3 17,113L6.5,101C3.5,97.5 2.5,94.5 2.5,90V30C2.5,25.5 3.5,22.5 6.5,19L17,7C20,3.7 22.5,2.5 27,2.5Z',
  SQ_PLATI='M32,15.5H68C71,15.5 72.7,16.3 74.5,18.5L81.5,26.5C83.5,28.8 84.5,31 84.5,34V86C84.5,89 83.5,91.2 81.5,93.5L74.5,101.5C72.7,103.7 71,104.5 68,104.5H32C29,104.5 27.3,103.7 25.5,101.5L18.5,93.5C16.5,91.2 15.5,89 15.5,86V34C15.5,31 16.5,28.8 18.5,26.5L25.5,18.5C27.3,16.3 29,15.5 32,15.5Z',
  SQ_BORD=SQ_PLAT+'M36.5,24.5H63.5C65.8,24.5 67.2,25.2 68.6,26.8L73.7,32.6C75.2,34.4 75.8,36 75.8,38.3V81.7C75.8,84 75.2,85.6 73.7,87.4L68.6,93.2C67.2,94.8 65.8,95.5 63.5,95.5H36.5C34.2,95.5 32.8,94.8 31.4,93.2L26.3,87.4C24.8,85.6 24.2,84 24.2,81.7V38.3C24.2,36 24.8,34.4 26.3,32.6L31.4,26.8C32.8,25.2 34.2,24.5 36.5,24.5Z';
/* the print on the rim: a vine all the way round, a pair of leaves at every bend, now and then a berry */
const sqVine=()=>SQK.keep('sqvine',()=>{
  const {along,L,P,B}=SQK,f=v=>String(Math.round(v*10)/10),al=along([[30,9],[50,9],[70,9],[80,14],[88,24],[91,34],[91,60],[91,86],[88,96],[80,106],[70,111],[50,111],[30,111],[20,106],[12,96],[9,86],[9,60],[9,34],[12,24],[20,14]],224,true);let v='',lf='',be='';
  al.forEach((p,i)=>{if(i%2)return;const o=1.5*Math.sin(i/224*Math.PI*28);v+=(v?'L':'M')+f(p[0]-p[3]*o)+','+f(p[1]+p[2]*o);});
  for(let k=0;k<28;k++){const p=al[k*8+4],s=k%2?1:-1,a=Math.atan2(p[3],p[2]),c=Math.cos(a),z=Math.sin(a),t=(x,y)=>f(p[0]+x*c-s*y*z)+','+f(p[1]+x*z+s*y*c);
    lf+=`M${t(-3.5,-.4)}C${t(-3,-3.2)} ${t(-1,-4.3)} ${t(1.2,-4.2)}Q${t(.6,-1)} ${t(-3.5,-.4)}ZM${t(.6,0)}Q${t(2,-3)} ${t(4.8,-2.7)}Q${t(3.9,0)} ${t(.6,0)}Z`;if(k%2)be+=`M${f(p[0]+p[3]*2.9)},${f(p[1]-p[2]*2.9)}h.01`;}
  return L(v+'Z',B.blu,.75)+P(lf,B.blu)+L(be,B.blu,2.1,'stroke-linecap="round"');});
function sqRim(){
  const {B,P,ln,rg}=SQK,id='sqr'+(++czSeq);
  return `<defs>${rg(id,[[.62,'#fff'],[.8,'#eef2f7'],[1,'#fff']],.5,.5,.62)}</defs>`+P(SQ_PLAT+SQ_PLATI,`url(#${id})`,'fill-rule="evenodd"')+ln(SQ_PLAT,B.gold,1.1,'transform="translate(50 60) scale(.958 .966) translate(-50 -60)"')+sqVine()+P('M15.5,90V34C15.5,31 16.5,28.8 18.5,26.5L25.5,18.5C27.3,16.3 29,15.5 32,15.5H68C71,15.5 72.7,16.3 74.5,18.5L81.5,26.5L75.6,21.2C73.6,19.4 71.6,18.7 68.6,18.7H33.6C30.6,18.7 28.9,19.4 27.2,21.4L20.6,29C19,30.9 18.5,32.7 18.5,35.4V78Z','#000','opacity=".2"')+ln(SQ_PLATI,B.ink,1.4)+ln('M12,18L20,9C22,7 24,6 27,6H44','#fff',1.8,'opacity=".95"');
}
CZ_SHIELDS.platter='Dinner platter';CZ_SH_SHOP.platter='sh-platter';
czShieldPath=(f=>function(s){return s==='platter'?SQ_PLAT:f.apply(this,arguments);})(czShieldPath);
czArmsSVG=(f=>function(a,o){const h=f.apply(this,arguments);return a&&a.s==='platter'?h.replace(/<path d="[^"]*" class="cz-ol"/,m=>sqRim()+m):h;})(czArmsSVG);
czChargePos=(f=>function(a){
  if(!a||a.s!=='platter')return f.apply(this,arguments);
  let y=60,s=.62;if(a.d==='chief'){y=68;s*=.76;}else if(a.d==='bordure')s*=.8;else if(CZ_ORD[a.d])s*=.92;return {x:50,y,s};
})(czChargePos);
czDivBody=(f=>function(d,b,sp){return d==='bordure'&&sp===SQ_PLAT?`<path d="${SQ_BORD}" fill="${b}" fill-rule="evenodd"/>`:f.apply(this,arguments);})(czDivBody);
agLayer=(f=>function(key,m){return f.call(this,key,key==='sh|platter'?`<path d="${SQ_PLATI}"/>`:m);})(agLayer);
czChargeSpots=(f=>function(a){
  const sp=f.apply(this,arguments);if(!a||a.s!=='platter'||a.cn!==2&&a.cn!==3||a.ca&&a.ca!=='pale'&&a.ca!=='fess')return sp;
  const p=czChargePos(a);return czArrFit(a,sp,typeof a.px==='number'?a.px:p.x,typeof a.py==='number'?a.py:p.y,a.ps||1);
})(czChargeSpots);

/* ── 2. the Head Cook, a charge for the arms: a goose in a tall hat, its ladle up, an edict on the tray.
   3. the Silver Cloche, an emblem for the flag: one colour, its light and the edge of the edict cut out of it ── */
czCharge=(f=>function(k,c,d,flat){return k==='headcook'?SQK.gooseAt(48,50,.35,{c,d,sw:flat?3.4:4.4}):f.apply(this,arguments);})(czCharge);
CZ_CHB.headcook='a goose in a cook’s hat, a ladle in its wing, bearing an edict upon a tray';
EMBLEMS['e-cloche']='Silver Cloche';if(!CZ_EMBS.includes('e-cloche'))CZ_EMBS.push('e-cloche');FG_EU.add('e-cloche');
czEmblemSVG=(f=>function(e,x,y,r,col){
  if(e!=='e-cloche')return f.apply(this,arguments);
  const {q,cloche}=SQK,s=r/86,id='sqc'+(++czSeq);
  return `<g transform="translate(${q(x-100*s)},${q(y-80*s)}) scale(${s.toFixed(4)})"><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="160">${cloche({c:'#fff',d:'#000',sw:5.5})}</mask><rect width="200" height="160" fill="${col}" mask="url(#${id})"/></g>`;})(czEmblemSVG);

/* ── 4. the Place Setting, a flag pattern: the first colour the cloth, the second its checks and the rim, the third the plate and
   the cutlery; the nation's emblem is what is served ── */
const sqTable=()=>SQK.mould('sqflag',()=>{
  const {q,P,R,C,G,FORK,KNIFE,SPOON}=SQK,[a,b,c,k]=['\u0002','\u0003','\u0004','\u0005'],cut=(d,x,z=1.46)=>G(`translate(${x} ${q(100-50*z)}) scale(${z})`,P(d,k,'opacity=".34" transform="translate(1.8 2.6)"')+P(d,c,`stroke="${k}" stroke-width="1.5" stroke-linejoin="round"`)),ring=(r,s,w,o)=>C(150,100,r,'none',`stroke="${s}" stroke-width="${w}"${o||''}`);
  return R(0,0,300,200,a)+`<defs><pattern id="\u0001" width="40" height="40" patternUnits="userSpaceOnUse" x="10" y="0">${R(0,0,20,40,b)+R(0,0,40,20,b)}</pattern></defs>`+R(0,0,300,200,'url(#\u0001)','opacity=".22"')+cut(FORK,48)+cut(KNIFE,246)+cut(SPOON,274,1.2)
    +C(153,106,78,k,'opacity=".34"')+C(150,100,78,c,`stroke="${k}" stroke-width="2"`)+ring(70,b,7)+ring(65,a,1.6)+ring(74.6,a,1.6)+ring(52,k,1.2,' opacity=".28"');});
FG_PAT.placeset=(a,b,c)=>[SQK.cast(sqTable(),a,b,c,cuMix(a,'#1a0b20',.46)),150,100,.72];
PATTERNS.placeset=['Place Setting',3];FG_PU.placeset='fp-placeset';FG_PFB.placeset='centre';FG_UNDER.placeset=2;

/* ── 5. Royal Icing, a frame: the flag as the front of a celebration cake, piped all the way round. Drawn 392 wide with the flag
   300 of them, set at 300/392 ── */
const SQ_FZ=300/392;
CZ_FR['f-royalicing']=[46*SQ_FZ,52*SQ_FZ,300*SQ_FZ,48*SQ_FZ].map(SQK.q);
czFrameArt=(f=>function(fr,H,id){
  if(fr!=='f-royalicing')return f.apply(this,arguments);
  return sqIcing().map(b=>`<g transform="translate(${SQK.q(46*SQ_FZ)} ${SQK.q(52*SQ_FZ)}) scale(${SQ_FZ.toFixed(5)})">${SQK.cast(b)}</g>`);
})(czFrameArt);
function sqIcing(){
  const {B,q,R,C,G,ln,st,mould,shell,rosette}=SQK,H=200,m=30,use=(id,x,y,a)=>`<use href="#\u0001${id}" transform="translate(${q(x)} ${q(y)})${a?` rotate(${a})`:''}"/>`,ns=[0,1,2,3,4,5],nv=[0,1,2,3];
  return [mould('sqiceA',()=>{const d='M-25,0Q0,17 25,0',e='M-25,-4Q0,8 25,-4',sw=ln(d,B.ink,5.4)+ln(d,'#fffdf6',3.2)+ln(e,B.ink,4)+ln(e,B.mint,2.2)+C(-25,-2,3.2,'#fffdf6',st(1.3))+C(25,-2,3.2,'#fffdf6',st(1.3))+C(0,13.5,1.9,B.gold,st(.9));
      return `<defs><g id="\u0001w">${sw}</g></defs>`+R(-26,-22,360,260,'#000','rx="12" opacity=".16"')+R(-m,-m,360,260,B.pink,st(2)+' rx="12"')+R(5-m,5-m,350,250,'none','stroke="#fff" stroke-width="2" rx="8" opacity=".5"')
        +ns.map(i=>use('w',i*50+25,13-m)+use('w',i*50+25,H+m-14)).join('')+nv.map(i=>use('w',14-m,i*50+25,90)+use('w',286+m,i*50+25,-90)).join('');}),
    mould('sqiceB',()=>{let o=`<defs><g id="\u0001s">${shell(0,0,0,.8)}</g><g id="\u0001r">${rosette(0,0,1.45)}</g></defs>`+R(0,0,300,H,'none',st(2))+ln(`M1.5,${H}V1.5H300`,'#000',3,'opacity=".14"');
      for(let i=0;i<17;i++){const x=(i+.5)*300/17;o+=use('s',x,-1)+use('s',300-x,H+1,180);}for(let i=0;i<11;i++){const y=(i+.5)*H/11;o+=use('s',301,y,90)+use('s',-1,H-y,-90);}
      return o+[[-21,-21],[321,-21],[-21,H+21],[321,H+21]].map(([x,y])=>use('r',x,y)).join('');})];
}

/* ── 6. Table Silver, a banner pattern: forks, knives and spoons set out in rows, a spark between ── */
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-tablesilver')return f.apply(this,arguments);
  const {P,G,FORK,KNIFE,SPOON,keep}=SQK,id='czp'+(++czSeq),b=keep('sqsilver',()=>{const u=(d,x,y)=>G(`translate(${x} ${y}) scale(.86) translate(0 -50)`,P(d,'currentColor')),dm=(x,y)=>`M${x},${y-8}q1,7 8,8q-7,1 -8,8q-1,-7 -8,-8q7,-1 8,-8Z`,l=[FORK,KNIFE,SPOON];let o='',s='';for(let i=0;i<6;i++){const x=21+i*42;o+=i%2?u(l[i%3],x,116)+u(l[i%3],x,0):u(l[i%3],x,58);s+=i%2?dm(x,58):dm(x,116)+dm(x,0);}return o+P(s,'currentColor');});
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><defs><pattern id="${id}" width="252" height="116" patternUnits="userSpaceOnUse">${b}</pattern></defs><rect width="1000" height="320" fill="url(#${id})"/></svg>`;
})(czPatSVG);

/* ── 7. the State Cake beside the capital: three storeys and a flag, until the drawing with its columns and its door has come ── */
const SQ_CAKE=[['M45.2,46.8V44.4H78.8V46.8Z','#cdd6de'],['M47.8,44.4V35.4H76.2V44.4Z','#f9c6cf'],['M47.8,37.9V35.4H76.2V37.9L71.5,39.2L66.7,37.9L62,39.2L57.3,37.9L52.5,39.2Z','#fffdf6'],['M59.8,44.4V39.7C59.8,37.7 64.2,37.7 64.2,39.7V44.4Z','#5b2f22'],['M51.3,35.4V34H52.5V28.2H71.5V34H72.8V35.4Z','#fffdf6'],['M52.1,28.2V21.6H71.9V28.2Z','#9fd0b3'],['M55.8,21.3V16.3H68.2V21.3Z','#fff1c9'],['M61.6,16.3V5.3H69.3L67.8,7.3L69.3,9.4H62.4V16.3Z','#b31f4f']];
SHOP_PIN['pn-statecake']=SQ_CAKE.map(([d,c])=>`<path d="${d}" fill="${c}" stroke="currentColor" stroke-width=".7" stroke-linejoin="round"/>`).join('');
sgPinLayer('pn-statecake',SQ_CAKE);

/* ── 8. the Waffle Plain, the land on the map: ridges and pockets in the nation's own colour, and now and then butter and syrup.
   One tile, 45 by 40, laid side by side; far out only the pockets are left ── */
const SQ_WAF=(()=>{let dk='',sh='',hi='';for(let j=0;j<8;j++)for(let i=0;i<9;i++){const x=i*5,y=j*5;dk+=`M${x+.75},${y+.75}h3.5v3.5h-3.5Z`;sh+=`M${x+.75},${y+4.25}v-3.5h3.5l-.85,.85h-1.8v1.8Z`;hi+=`M${x+4.25},${y+.75}v3.5h-3.5l.85,-.85h1.8v-1.8Z`;}
  const at=[[11.5,11],[34,30]],all=(l,f)=>at.map(([x,y])=>`M${x+l[0]},${y+l[1]}`+f).join('');
  return {dk,sh,hi,syr:all([-5.5,.5],'c-1,-4 3.5,-5.5 6.5,-4.500c4,-1 6,2.500 4.500,5.500c1.500,2.500 -2,4 -4.500,2.500c-3,2 -7,0 -6.500,-3.500Z'.replace(/(\.\d*?[1-9])0+(?!\d)/g,'$1')),wet:all([-4,-1.5],'c.5,-1.5 2.5,-2 4,-1.7'),but:all([-2.6,-1.7],'l4.6,.2l1,1v2.900l-4.600,-.2l-1,-1Z'.replace(/(\.\d*?[1-9])0+(?!\d)/g,'$1')),top:all([-2.6,-1.7],'l4.6,.2l1,1l-4.6,-.2Z')};})();
let SQ_WP=null;
CTG_TE.push('te-waffle');
ctgFinish=(f=>function(g,M,o,cells,te,col){
  if(te!=='te-waffle')return f.apply(this,arguments);
  const px=M.s*HEX_W;if(M.draft||px<7||!cells.length)return;const far=px<13;
  if(!SQ_WP){SQ_WP={};for(const k in SQ_WAF)SQ_WP[k]=new Path2D(SQ_WAF[k]);}
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;g.beginPath();for(const i of cells){hexFill(g,i,HEX_R+0.4);const x=MAP.cx[i],y=MAP.cy[i];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
  g.clip();g.globalAlpha=.44;g.fillStyle=col;g.fill();g.globalAlpha=.14;g.fillStyle='#fff';g.fill();g.lineCap='round';g.lineJoin='round';
  for(let j=Math.floor((y0-HEX_R)/40);j*40<y1+HEX_R;j++)for(let i=Math.floor((x0-HEX_R)/45);i*45<x1+HEX_R;i++){g.save();g.translate(i*45,j*40);sqWaffleTile(g,far);g.restore();}
})(ctgFinish);
/* what a tile is made of, from the bottom up: [the path, its colour, how strongly, a line's width] */
const SQ_WL=[['dk','#3d1f0c',.2],['sh','#3d1f0c',.3],['hi','#ffffff',.42],['syr','#a4551a',.82],['wet','#ffdca0',.9,.6],['but','#f4cf5a',1],['but','#5d3110',1,.4],['top','#fff3b8',1]];
function sqWaffleTile(g,far){for(const [k,c,a,w] of SQ_WL){if(far&&k!=='dk'&&k!=='but')continue;g.globalAlpha=a;if(w){if(far)continue;g.strokeStyle=c;g.lineWidth=w;g.stroke(SQ_WP[k]);}else{g.fillStyle=c;g.fill(SQ_WP[k]);}}}
/* the same waffle for the Shop's and Customise's picture of the land */
function sqWaffleSVG(own,ownD,u,id){
  const {P,ln}=SQK;return `<defs><pattern id="${id}m" x="9" y="8" width="45" height="40" patternUnits="userSpaceOnUse">${SQ_WL.map(([k,c,a,w])=>w?ln(SQ_WAF[k],c,w,`opacity="${a}"`):P(SQ_WAF[k],c,`fill-opacity="${a}"`)).join('')}</pattern></defs><path d="${ownD}" fill="#fff" fill-opacity=".14"/><path d="${ownD}" fill="url(#${id}m)"/>`;
}

/* ── 9. the Pie Crust, the border on the map: pastry laid along the edge and pinched all the way round, by hand. The pinches are
   counted along the whole border once and kept, so they stand still ── */
function sqCrust(segs){
  const {q}=SQK,o={line:'',pin:'',lit:''};
  for(const l of mdLoops(segs)){o.line+='M'+l.map(p=>q(p[0])+','+q(p[1])).join('L')+'Z';
    let tot=0;const n=l.length,seg=l.map((p,i)=>{const b=l[(i+1)%n],m=Math.hypot(b[0]-p[0],b[1]-p[1]);tot+=m;return [p,b,m];}),k=Math.max(6,Math.round(tot/2.5));let i=0,acc=0;
    for(let t=0;t<k;t++){const u=(t+.5)*tot/k;while(i<n-1&&acc+seg[i][2]<u){acc+=seg[i][2];i++;}const [p,b,m]=seg[i],f=(u-acc)/(m||1),x=p[0]+(b[0]-p[0])*f,y=p[1]+(b[1]-p[1])*f,a=Math.atan2(b[1]-p[1],b[0]-p[0])+1.99,c=Math.cos(a),s=Math.sin(a);
      o.pin+=`M${q(x-1.35*c)},${q(y-1.35*s)}l${q(2.7*c)},${q(2.7*s)}`;o.lit+=`M${q(x-1.2*c-.35*s)},${q(y-1.2*s+.35*c)}l${q(1.5*c)},${q(1.5*s)}`;}}
  return o;
}
/* the crust, from the ground up: [which line, its colour, its width] */
const SQ_CL=[['line','#7a4214',5],['line','#e2a24c',4.1],['pin','#a96422',2.5],['pin','#f9d58f',1.75],['lit','#fff6d8',.45]];
CTG_TB.push('tb-piecrust');
const SQ_CRUSTS=new WeakMap();
ctgBorder=(f=>function(g,M,o,cells,tb,col,mine){
  if(tb!=='tb-piecrust')return f.apply(this,arguments);
  const s=M.s,T=M.T,out=(i,j)=>j<0||T.owner[j]!==o;g.lineJoin='round';g.lineCap='round';const line=(p,c,w)=>{g.strokeStyle=c;g.lineWidth=w;p?g.stroke(p):g.stroke();};
  if(M.draft||HEX_R*s<6.5){g.beginPath();edgeList(g,cells,out);line(null,M.col.sheet,Math.max(3.4,(mine?5.6:4.8)/s));line(null,'#7a4214',Math.max(2.6,(mine?4.4:3.8)/s));line(null,'#efb962',Math.max(1.6,(mine?2.9:2.4)/s));return;}
  let by=SQ_CRUSTS.get(T);if(!by)SQ_CRUSTS.set(T,by=new Map());let w=by.get(o);
  if(!w){const all=[],seg=[];let px=0,py=0;for(let i=0;i<MAP.N;i++)if(T.owner[i]===o)all.push(i);edgeList({moveTo(x,y){px=x;py=y;},lineTo(x,y){seg.push([px,py,x,y]);}},all,out);const d=sqCrust(seg);w={};for(const k in d)w[k]=new Path2D(d[k]);by.set(o,w);}
  const near=HEX_R*s>=9;g.save();g.translate(.7,1.4);g.globalAlpha*=.22;line(w.line,'#2b1733',4.6);g.restore();for(const [k,c,z] of SQ_CL)if(near||k!=='lit')line(w[k],c,z);
})(ctgBorder);
/* the same crust for the picture of the land: sides as [[x,y],[x,y]] */
function sqCrustSVG(sides){const {ln}=SQK,w=sqCrust(sides.map(([p,q])=>[p[0],p[1],q[0],q[1]]));return ln(w.line,'#2b1733',4.6,'opacity=".22" transform="translate(.7 1.4)"')+SQ_CL.map(([k,c,z])=>ln(w[k],c,z)).join('');}

/* ── 10. Pistachio, for the territory on the world map ── */
CTG_MC['#B7D38A']=['hx-pistachio','Pistachio'];

/* ── 11. Dish of the Day, a look of the poster: a checked cloth, a menu card, and on it the good platter with the nation as a pie.
   The filling and the lattice go on with the land, so its rivers, roads and towns lie over them; the crust is the border. The words
   over the name are the menu's, and the first of the facts says how many it serves ── */
PST_LOOKS.dish={n:'Dish of the Day',lock:'pl-dish',pack:'banqpack',paper:'#fff6e4',ink:'#2b1733',ink2:'#6a4a58',accent:'#b31f4f',veil:0.5,ol:'#2b1733',frame:'dish',wash:true,
  pal:{'--sea':'#eef2f7','--sea-2':'#f9fbfd','--land':'#e6e3d3','--hill':'#dfddca','--mount':'#d2ccbb','--forest':'#d4dcc6','--marsh':'#d8e3dd','--arid':'#ece1c8','--polder':'#e0e3c8','--coast':'#8a97a9','--terr-a':'.5','--ink':'#2b1733','--sheet':'#fffdf6','--stamp':'#2d56a5','--down':'#b31f4f','--accent':'#b31f4f'}};
MAP_LAYERS.push({stage:'land',kinds:['visit'],draw:M=>{
  const R=PST.run;if(!R||R.L.frame!=='dish')return;const own=M.byO.get(R.mi);if(!own||!own.length)return;const g=M.g,z=Math.max(1,1.5/M.s);
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;g.beginPath();for(const i of own){hexFill(g,i,HEX_R+0.5);const x=MAP.cx[i],y=MAP.cy[i];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
  x0-=HEX_W;x1+=HEX_W;y0-=HEX_R;y1+=HEX_R;g.clip();g.fillStyle='#a02448';g.fill();const r=SQK.rnd(97);
  g.beginPath();for(const i of own)for(let k=0;k<3;k++){const x=MAP.cx[i]+(r()-.5)*15,y=MAP.cy[i]+(r()-.5)*15;g.moveTo(x+2.6,y);g.arc(x,y,2.6,0,Math.PI*2);}g.fillStyle='#c0305a';g.fill();g.strokeStyle='#6a1130';g.lineWidth=.6;g.stroke();
  /* the lattice: strips one way, then the other over them; wider apart when the whole nation is small on the sheet */
  g.lineCap='butt';const w=x1-x0,st=13*z;for(const m of [1,-1]){g.beginPath();for(let y=y0-w/3-st;y<y1+w/3+st;y+=st){g.moveTo(x0,y);g.lineTo(x1,y+m*w/3);}
    for(const [c,lw,a] of [['#7a4214',5.6,1],['#e2a24c',4.4,1],['#f9d58f',1.4,.85]]){g.strokeStyle=c;g.lineWidth=lw*z;g.globalAlpha=a;g.stroke();}g.globalAlpha=1;}
}});
MAP_LAYERS.push({stage:'over',kinds:['visit'],draw:M=>{
  const R=PST.run;if(!R||R.L.frame!=='dish')return;const own=M.byO.get(R.mi);if(!own||ctgLook(M.T.list[R.mi]).tb)return;
  M.g.save();try{ctgBorder(M.g,M,R.mi,own,'tb-piecrust',M.T.list[R.mi].col,true);}finally{M.g.restore();}
}});
pstRender=(f=>async function(look,shape,big){
  if(look==='dish'){try{sqArt();for(let i=0;i<40&&!LZ.mods.sqart&&!LZ.bad.sqart;i++)await new Promise(r=>setTimeout(r,100));}catch(e){}}
  return f.apply(this,arguments);
})(pstRender);
/* a dish with its corners cut and rounded: x, y, width, height, the cut and the rounding */
function sqDish(x,y,w,h,c,r){const p=new Path2D(),l=[[x+c,y],[x+w-c,y],[x+w,y+c],[x+w,y+h-c],[x+w-c,y+h],[x+c,y+h],[x,y+h-c],[x,y+c]];p.moveTo(x+w/2,y);for(let i=1;i<=8;i++){const a=l[i%8],b=l[(i+1)%8];p.arcTo(a[0],a[1],b[0],b[1],r);}p.closePath();return p;}
pstFrame=(f=>function(g,W,H,L){
  if(L.frame!=='dish')return f.apply(this,arguments);
  const B=SQK.B,Sh=Object.values(PST_SHAPES).find(s=>s.W===W&&s.H===H)||PST_SHAPES.portrait,[mx,my,mw,mh]=Sh.map,wide=W>H*1.2;g.sqDish={x:mx+mw/2,y:my+mh/2};
  g.fillStyle='#fff4ee';g.fillRect(0,0,W,H);g.fillStyle=B.ras;g.globalAlpha=.3;for(let i=0;i*24<W;i++)g.fillRect(i*24,0,12,H);for(let i=0;i*24<H;i++)g.fillRect(0,i*24-6,W,12);g.globalAlpha=1;
  /* the menu, one card or two */
  const card=(x,y,w,h)=>{const p=sqDish(x,y,w,h,9,5);g.fillStyle='rgba(43,23,51,.2)';g.save();g.translate(1.5,3);g.fill(p);g.restore();g.fillStyle=B.cream;g.fill(p);g.strokeStyle=L.ink;g.lineWidth=1.5;g.stroke(p);g.strokeStyle=L.accent;g.lineWidth=.9;g.stroke(sqDish(x+4,y+4,w-8,h-8,8,4));};
  if(wide)card(14,14,mx-22,H-28);else{card(14,12,W-28,my-18);card(14,my+mh+6,W-28,H-my-mh-18);}
  /* a fork and a knife, where the cloth leaves them room */
  const cut=(d,x,y,z)=>{const p=new Path2D(d);g.save();g.translate(x,y-50*z);g.scale(z,z);g.save();g.translate(2,3);g.fillStyle='rgba(43,23,51,.2)';g.fill(p);g.restore();g.fillStyle=B.sil;g.fill(p);g.strokeStyle=L.ink;g.lineWidth=1.3;g.lineJoin='round';g.stroke(p);g.restore();};
  if(!wide)cut(SQK.FORK,mx/2-1,my+mh/2,1.25);cut(SQK.KNIFE,W-mx*(wide?0:.5)-(wide?19:0),my+mh/2,1.25);
})(pstFrame);
/* the map as what lies in the well of a platter: white china, a blue band, a line of gold */
pstWash=(f=>function(c,k,L){
  if(L.frame!=='dish')return f.apply(this,arguments);
  const t=document.createElement('canvas');t.width=c.width;t.height=c.height;const g=t.getContext('2d');if(!g)return c;const w=c.width/k,h=c.height/k,B=SQK.B;g.scale(k,k);
  const out=sqDish(2,2,w-5,h-7,46,16),well=sqDish(21,21,w-43,h-45,38,14),line=(p,s,z,a,d)=>{g.strokeStyle=s;g.lineWidth=z;g.globalAlpha=a==null?1:a;g.setLineDash(d||[]);g.stroke(p);g.globalAlpha=1;};
  g.save();g.translate(2,4);g.fillStyle='rgba(43,23,51,.28)';g.fill(out);g.restore();g.fillStyle=B.ice;g.fill(out);
  g.save();g.clip(well);g.drawImage(c,0,0,w,h);line(well,'#2b1733',9,.12);g.restore();
  const band=sqDish(11.5,11.5,w-24,h-26,42,15);line(band,B.blu,6.5);line(band,B.ice,6.5,.9,[1.5,5]);line(sqDish(5.5,5.5,w-12,h-14,45,16),B.gold,1);line(well,'#2b1733',1);line(out,'#2b1733',1.8);return t;
})(pstWash);
/* what stands in the corners of a map stands inside the platter's rim here */
const sqIn=(g,x,y,w,h)=>g&&g.sqDish?[x+(x+w/2<g.sqDish.x?24:-24),y+(y+h/2<g.sqDish.y?22:-26)]:[x,y];
pstCompass=(f=>function(g,x,y,...r){const p=sqIn(g,x,y,0,0);return f.call(this,g,p[0],p[1],...r);})(pstCompass);
pstInset=(f=>function(g,x,y,w,h,...r){const p=sqIn(g,x,y,w,h);return f.call(this,g,p[0],p[1],w,h,...r);})(pstInset);
pstScaleBar=(f=>function(g,x,y,s,L,at){if(g&&g.sqDish)return f.call(this,g,x+(at==='l'?48:at==='r'?-48:0),y+(y<g.sqDish.y?22:-24),s,L,at);return f.apply(this,arguments);})(pstScaleBar);
pstText=(f=>function(g,t,x,y,o){
  if(!g||!g.sqDish)return f.apply(this,arguments);
  if(t==='Population')return f.call(this,g,'Serves',x,y,o);
  if(/^A map of\b/.test(t)){const m=LZ.mods.sqart,d=m&&m.say('dish');if(!d)return f.call(this,g,'Dish of the Day',x,y,{...o,fill:'#b31f4f'});
    const z=Math.min(.36,(o.max||320)/589);g.save();g.translate(x-294.7*z,y+3);g.scale(z,z);g.fillStyle='#b31f4f';g.fill(new Path2D(d));g.restore();return o.size;}
  return f.apply(this,arguments);
})(pstText);
/* the same dish in little, for the Shop and Customise */
function sqPosterMini(n){
  const nm=String(n&&n.name||'').toUpperCase().slice(0,18),m=sqArt();let sv='';try{sv=fmtPop(popNow(n));}catch(e){}if(m)return m.small(esc(nm),nm.length,esc(sv));
  const {B,R}=SQK;return `<svg class="ctg-pst sq-pst" viewBox="0 0 300 420" aria-hidden="true">${R(0,0,300,420,'#f9d9de')+R(18,24,264,90,B.ras,'rx="8"')+`<ellipse cx="150" cy="238" rx="130" ry="86" fill="${B.ice}" stroke="${B.blu}" stroke-width="8"/>`+R(44,334,212,60,B.ice)}</svg>`;
}

/* ── 13. the Long Table, a nation card, its picture --sq-table (CSS); asked for when a card in it is drawn ── */
czHeroCls=(f=>function(n){try{const c=cz(n);if(c.cd==='cd-longtable'||c.st==='s-gravy'||c.mf==='m-specials'||c.m==='m-specials')sqArt();}catch(e){}return f.apply(this,arguments);})(czHeroCls);
shopCardMini=(f=>function(n,cd){if(cd==='cd-longtable')sqArt();return f.apply(this,arguments);})(shopCardMini);

/* ── 14. Approved, with Gravy, the stamp on every decree: the word on a gravy boat's shoulder, and what came out of the boat ── */
czStampArt=(f=>function(s,n){
  if(s!=='s-gravy')return f.apply(this,arguments);
  const draw=()=>{const {q,P,R,C,G,L,ln,rnd}=SQK,k='#8a3f12',id='sqs'+(++czSeq),Rn=rnd(8);let wear='';for(let i=0;i<70;i++)wear+=`M${q(Rn()*176)},${q(Rn()*112)}h.01`;
    return `<svg viewBox="-4 -4 184 120" aria-hidden="true"><defs><mask id="${id}" maskUnits="userSpaceOnUse" x="-4" y="-4" width="184" height="120">${R(-4,-4,184,120,'#fff')+L(wear,'#000',1.3,'stroke-linecap="round" opacity=".7"')}</mask></defs><g transform="rotate(-5 88 56)" mask="url(#${id})">`
      +ln('M88,21H15C10,21 8,23 8,28V55C8,60 10,62 15,62H22',k,3.2)+sqWord('approved',k,20.6,56.5,.2505)+P('M30,66C38,59 56,64 72,62C92,59 122,63 146,60C158,58 170,64 164,73C170,78 166,87 156,86C153,95 138,93 134,88C124,97 107,94 101,90C93,98 77,97 71,90C60,96 44,95 41,87C32,90 22,84 26,77C20,73 24,67 30,66Z',k)+[[20,89,2.6],[27,95,1.5],[168,95,2]].map(a=>C(...a,k)).join('')+sqWord('gravy','#fffaf0',40.7,84,.21)
      +G('translate(122 30.5) rotate(12) scale(-.57 .57)',P('M-13,1C-12,-4 -6,-4 -6,-9H6C6,-4 12,-4 13,1Z',k)+ln('M27,-25C39,-33 46,-17 28,-11',k,5)+P('M-46,-29C-36,-32 -26,-28 -18,-27C-4,-25 14,-26 31,-31C32,-14 18,-7 0,-7C-16,-7 -25,-13 -28,-21C-33,-24 -40,-26 -46,-29Z',k)+ln('M-20,-17C-8,-11 10,-11 23,-18','#fffaf0',2.8))+ln('M152.5,20C157,22 157.5,28 157,38C156.5,46 157,54 157,64',k,4.2)+'</g></svg>';};
  return sqArt()?SQK.keep('sqgravy',draw):draw();
})(czStampArt);

/* ── 15. Hot Chocolate (CSS), kept on this device like every colour: read again now that it is known ── */
try{if(JSON.parse(localStorage.getItem(CZ_DKEY)||'{}').acc==='a-hotchoc')CZ.disp.acc='a-hotchoc';}catch(e){}

/* ── 16. the passport's inscription: what the holder would say, and a clean plate with a corner of cake on it ── */
const sqCakePlate=(ink,sil)=>{const {B,P,G,C,el,st,FORK}=SQK;return el(0,4,48,34,B.ice,st(1.7))+el(0,4,43,29.5,'none',`stroke="${B.ras}" stroke-width="2.6"`)+el(0,4,31,20,'#f1f4f8','stroke="#c9d1dc" stroke-width="1"')+G('translate(-6 0) rotate(-12)',P('M-16,11L-2,-13C6,-12 13,-6 17,4Z',B.cusl,st(1.5))+P('M-16,11L17,4L17.5,9L-15,16.5Z',B.ras,st(1.5))+P('M-15,16.5L17.5,9L18,12L-14,19Z',B.crul,st(1.5))+C(3,-7,3.6,B.lob,st(1.3)))+[[18,14],[23,10],[14,18],[-22,-4]].map(([x,y])=>C(x,y,1,B.crud)).join('')+G('translate(32 -2) rotate(28) scale(.52) translate(0 -50)',P(FORK,sil,st(2.4)));};
const sqEaten=ink=>sqWord('eaten',ink,8,38,.4667)+sqWord('sayno',ink,8,74,.4667)+SQK.G('translate(462 48)',sqCakePlate(ink,SQK.B.sil));
ppObsSVG=(f=>function(n,d){
  const h=f.apply(this,arguments);let ins='';try{ins=n?cz(n).ins:'';}catch(e){}if(ins!=='in-sayno')return h;
  const dark=d&&d.g&&d.g.tint==='pt-night',[bg]=d&&d.g&&d.g.tc?ppTintOf(d.g.tc):PP_TINT[d&&d.g&&d.g.tint]||PP_TINT['pt-cream'],[ras,ink]=dark?['#ef7f9b','#fff6e4']:['#b31f4f','#2b1733'];
  return h.replace(/(<svg x="168" y="300")/,()=>`<g class="pp-ins"><rect x="22" y="128" width="256" height="66" rx="2" fill="${bg}" fill-opacity=".96" stroke="${ink}" stroke-width="1"/><path d="M22,133.5H278M22,188.5H278" stroke="${ras}" stroke-width="1.6"/><g transform="translate(30.4 139.4) scale(.46)">${sqEaten(ink)}</g></g><svg x="168" y="300"`);
})(ppObsSVG);
const sqInsMini=()=>`<span class="shop-ins-mini sq"><svg viewBox="0 0 520 92" aria-hidden="true">${sqEaten('currentColor')}</svg></span>`;

/* ── 18. the Specials Board, a motto frame (CSS): chalk on slate, so the motto stands without quotation marks ── */
hero=(f=>function(n){const h=f.apply(this,arguments);return typeof h==='string'&&h.includes('mf-specials')?h.replace(/(<p class="hero-motto mf-specials">)“([\s\S]*?)”(?=<)/,'$1$2'):h;})(hero);
/* ── 19. the Bill of Fare, a letter paper: a folded menu with a checked spine, a gold cord, a border, and one drop of gravy (all
   CSS; the pictures are --sq-ledge, --sq-head, --sq-frame, --sq-drop and --sq-cord). Wherever it or the Specials Board is shown on its own
   the pictures are asked for ── */
const sqAsk=h=>{if(typeof h==='string'&&(h.includes('lp-i-fare')||h.includes('mf-specials')))sqArt();return h;};
czArt=(f=>function(){return sqAsk(f.apply(this,arguments));})(czArt);
rcUlArt=(f=>function(){return sqAsk(f.apply(this,arguments));})(rcUlArt);
lpClass=(f=>function(){return sqAsk(f.apply(this,arguments));})(lpClass);
{const v=LP_X['lp-i-fare']={n:'Bill of Fare',bg:'#fff8ea',ink:'#2b1733',bd:'#dcc79d',acc:'#8e1c40',ff:"'Bodoni Moda',Georgia,serif",
    pat:'var(--sq-head,none),var(--sq-ledge,linear-gradient(90deg,#d98aa3,#d98aa3)),linear-gradient(#fffaf0,#fbf0da)',ps:'62% auto,9px auto,100% 100%',pr:'no-repeat,repeat-y,no-repeat',po:'58% 8%,0 0,0 0'};
  try{const el=document.createElement('style');el.id='lp-papers-sq';el.textContent=`.lp-i-fare{--lp-bg:${v.bg};--lp-ink:${v.ink};--lp-bd:${v.bd};--lp-acc:${v.acc};--lp-pat:${v.pat};--lp-ps:${v.ps};--lp-pr:${v.pr};--lp-ff:${v.ff};background-position:${v.po}}`;document.head.appendChild(el);}catch(e){}}
/* ── 20. the Jam Tart, instead of a seal: pastry pinched by hand, raspberry, a crown on top (--sq-tart) ── */
dmWaxN=(f=>function(n,ls){if(ls!=='ls-sq-tart'||!n)return f.apply(this,arguments);sqArt();return '<span class="dm-wax ls-sq-tart" aria-hidden="true"></span>';})(dmWaxN);
if(typeof LS_HEX==='object'&&LS_HEX)LS_HEX['ls-sq-tart']='#B31F4F';
/* ── 21. Yours, with crumbs, a sign-off: a biscuit somebody has started on ── */
const SQ_SIGN=()=>{const {B,P,C,G,st}=SQK,c='currentColor',r=26,q=SQK.q,X=v=>q(v*r),e=`M${-r},0C${-r},${X(-.55)} ${X(-.55)},${-r} 0,${-r}C${X(.14)},${-r} ${X(.28)},${X(-.97)} ${X(.4)},${X(-.92)}C${X(.3)},${X(-.7)} ${X(.42)},${X(-.52)} ${X(.62)},${X(-.52)}C${X(.56)},${X(-.3)} ${X(.74)},${X(-.12)} ${X(.97)},${X(-.2)}C${X(1.02)},${X(.5)} ${X(.55)},${r} 0,${r}C${X(-.55)},${r} ${-r},${X(.55)} ${-r},0Z`;
  return sqWord('yours',c,4,42,.36)+sqWord('crumbs',c,34,86,.37)+G('translate(300 34) rotate(8)',P(e,B.cru,st(1.9))+P(e,'none',`stroke="${B.crud}" stroke-width="1.3" stroke-dasharray=".1 4.6" stroke-linecap="round" transform="scale(.82)"`)+[[-.4,-.35],[.05,-.42],[-.5,.15],[-.05,.05],[.4,.2],[-.2,.5],[.3,.6]].map(([x,y])=>C(x*r,y*r,1.7,B.crub)).join(''))
    +P([[268,62,2.6],[277,70,1.7],[284,78,3],[296,70,1.5],[306,82,2.2],[320,74,1.7],[272,89,1.8],[262,98,1.3],[330,88,1.3],[292,94,1.4]].map(([x,y,s])=>`M${q(x-s)},${y}L${q(x-s*.2)},${q(y-s)}L${q(x+s)},${q(y-s*.2)}L${q(x+s*.3)},${q(y+s)}Z`).join(''),B.cru,st(1.1));};
dmSignN=(f=>function(n,lg){
  if(!n||lg!=='lg-sq-crumbs')return f.apply(this,arguments);
  const ld=String(n.leader||''),ru=String(n.ruler||'').trim(),who=esc(ru?`${ru}, ${ld} of ${n.name}`:`The ${ld} of ${n.name}`);
  return `<span class="dm-sig hc sq-crumbs"><svg viewBox="0 0 340 104" width="160" height="49" role="img" aria-label="Yours, with crumbs">${sqArt()?SQK.keep('sqsign',SQ_SIGN):SQ_SIGN()}</svg>${who}</span>`;})(dmSignN);
/* ── 22. Trolley Post: a stamp of the cook pushing the sweet trolley, letters on its lower shelf (--sq-post), the sender's name on
   its band, cancelled as the flag's is ── */
dmStampN=(f=>function(n,lm,t){
  if(lm!=='lm-trolley')return f.apply(this,arguments);
  sqArt();const nm=String(n&&n.name||'').toUpperCase().slice(0,16),w=Math.min(18,196/(Math.max(1,nm.length)*.86));
  return f.call(this,n,'lm-flag',t).replace('dm-pm lm-flag','dm-pm lm-trolley').replace(/<span class="dm-pm-st"><span class="dm-pm-in">[\s\S]*?<small>POSTAGE<\/small><\/span><\/span>/,()=>`<span class="dm-pm-st"><svg viewBox="0 0 300 238" aria-hidden="true"><text x="27" y="${SQK.q(34.5+w*.36)}" font-family="'Bodoni Moda',Georgia,serif" font-weight="700" font-size="${SQK.q(w)}" letter-spacing="1.2" fill="#fff6e4">${esc(nm)}</text></svg></span>`);})(dmStampN);

/* ── 23. the Chef's Hat (headwear 45), pleated by somebody who meant it; 24. the Tucked Napkin (detail 35), and what was for lunch ── */
const SQ_W=45,SQ_X=35;
if(PT_ROW_BY.w&&Array.isArray(PT_ROW_BY.w[2])&&PT_ROW_BY.w[2].length===SQ_W)PT_ROW_BY.w[2].push('Chef’s hat');
if(PT_ROW_BY.x&&Array.isArray(PT_ROW_BY.x[2])&&PT_ROW_BY.x[2].length===SQ_X)PT_ROW_BY.x[2].push('Tucked napkin');
PT_SHOP['w'+SQ_W]='rp-chefhat';PT_SHOP_BY['rp-chefhat']='w'+SQ_W;PT_SHOP['x'+SQ_X]='rp-napkin';PT_SHOP_BY['rp-napkin']='x'+SQ_X;
PT_HAT_S[SQ_W]=.9;
const sqHat=()=>SQK.keep('sqhat',()=>{
  const T='M33.5,31.5C24.5,31 20,22.5 25,17C24,9.5 31.5,5.5 37.5,8.5C41,2.5 52,2 55.5,7.5C62,3.5 71,7.5 70.5,15C76,20 73,29 64.5,30.5C54,26.8 43,27.4 33.5,31.5Z',TB='M32.8,40.5C32.5,37 32.5,33.5 32.8,30.5C42,25.5 55,24.8 64.2,29C64.7,31.8 64.8,34.5 64.5,37.2C54.5,33.4 42.5,34.8 32.8,40.5Z';
  return fwPap(T,1.5)+ptL('M69.2,11L73,21.5M67,9L72,26M64.6,8.2L69.6,28.2M62.2,8.4L66.6,28.8M60,9.2L63.4,24M58,10.6L60,19',.6,.8)+fwInk('M39.5,27C37.5,22.5 37,18 38.5,14.5M46.5,25.6C45,20 45.2,15 47,11.5M54.5,25.6C55,20.5 56.5,16.5 59,13.8M61.5,27.5C63.5,24.5 65.8,22 68,21',1.05)+fwPap(TB,1.5)+fwInk('M35.5,36.5C44,32 53.5,31 62,33.8',.5);});
const sqNapkin=()=>SQK.cast(SQK.mould('sqnapkin',()=>{
  const N='M37.5,66C43,71 50,73.5 57.5,71.5C62,74 65.5,78.5 66,84C66.5,91 63,99 58,106H30C27,98 25.5,89 27.5,81C29,74.5 32.5,69 37.5,66Z',q=SQK.q;let gh='';for(let i=0;i<9;i++)gh+=`M${q(24+i*5.4)},62L${q(20+i*5.4)},106M20,${q(66+i*5.4)}L70,${q(69+i*5.4)}`;
  return `<clipPath id="\u0001n"><path d="${N}"/></clipPath>`+fwPap(N,1.3)+`<g clip-path="url(#\u0001n)">${ptL(gh,2.5,.34)+ptL(gh,.4,.5)}</g>`+fwInk(N,1.3)+fwPap('M37,66.5C32,64.5 27.5,65.5 25.5,69.5C29.5,72.5 34.5,72 38.5,69.5Z',1.2)+fwPap('M56.5,71C59.5,67.5 64.5,67 67.5,70C65,74 60.5,75 57,73.5Z',1.2)+fwInk('M29,69.5C32,69.8 34.5,69.3 36.5,68.3M59,72C61.5,71.8 63.5,71.2 65,70.3',.6)
    +ptK('M43.1,75.4C44.4,74.2 46.9,74.8 47.2,76.7C48.1,78.5 45.9,79.8 44.4,79C42.5,79.2 41.9,76.7 43.1,75.4Z')+ptK('M47.6,79.9a.8,.8 0 1 0 1.6,0a.8,.8 0 1 0 -1.6,0ZM41.3,80.4a.6,.6 0 1 0 1.2,0a.6,.6 0 1 0 -1.2,0Z');}));
ptBust=(f=>function(seed,look,old){
  const L=look||{},w=L.w===SQ_W,x=L.x===SQ_X;if(!w&&!x)return f.apply(this,arguments);
  const o=f.call(this,seed,{...L,...(w?{w:0}:{}),...(x?{x:0}:{})},old),add=[x?sqNapkin():'',w?sqHat():''].filter(Boolean);
  return {...o,lay:o.lay+add.join(''),list:[...o.list,...add],s:Math.min(o.s||1,w?PT_HAT_S[SQ_W]:1)};
})(ptBust);

/* ── 25. Pretzel Guilloche, a banknote engraving: two pretzels with their salt, the bank's waves behind them ── */
CU_PATS.pretzel='Pretzel Guilloche';CU_LOCK.pat.pretzel='cn-pretzel';
cuPattern=(f=>function(pat,id,ink,n){
  if(pat!=='pretzel')return f.apply(this,arguments);
  return SQK.keep('sqpretzel',()=>{const {q}=SQK,i='\u0002',Z='M7.6,8.6C5,5.5 3.2,2.6 .8,.6C-1,-.9 -1,-2.6 .3,-3.6C3,-6.4 5.6,-8.3 8.6,-7.9C12.6,-7.4 14,-3.6 13,.2C11.6,5.2 6.2,8.4 0,8.4C-6.2,8.4 -11.6,5.2 -13,.2C-14,-3.6 -12.6,-7.4 -8.6,-7.9C-5.6,-8.3 -3,-6.4 -.3,-3.6C1,-2.6 1,-.9 -.8,.6C-3.2,2.6 -5,5.5 -7.6,8.6',ln=(d,w,o)=>`<path d="${d}" fill="none" stroke="${i}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;let gu='';
    for(let k=0;k<4;k++)for(let x=-1;x<=41;x+=2)gu+=(x<0?'M':'L')+x+','+q(17+1.5*k-2.25+5*Math.sin(x/20*Math.PI));
    const pr=(x,y,r)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(.66)">${ln(Z,4.2,.42)+ln(Z,.8,.95)+ln('M-9,-6.9h.01M-12.3,-1h.01M-9.5,4.6h.01M-3.5,7.5h.01M3.5,7.5h.01M9.5,4.6h.01M12.3,-1h.01M9,-6.9h.01M0,-1.5h.01',1.5,1)}</g>`;
    return `<pattern id="\u0001" width="40" height="34" patternUnits="userSpaceOnUse">${ln(gu,.3,.7)+pr(10,8.5,-7)+pr(30,25.5,7)+ln('M30,5.5l1.3,2.5l2.5,1.3l-2.5,1.3l-1.3,2.5l-1.3,-2.5l-2.5,-1.3l2.5,-1.3ZM10,22.5l1.3,2.5l2.5,1.3l-2.5,1.3l-1.3,2.5l-1.3,-2.5l-2.5,-1.3l2.5,-1.3Z',.5,.9)}</pattern>`;}).split('\u0001').join(id).split('\u0002').join(ink);
})(cuPattern);
/* ── 26 and 27. Chocolate, in Foil, a coin's metal: gold foil crinkled round the rim, its torn edge folded back over the chocolate
   everything is struck in. Bitten, a shape in any metal: somebody has already tried it. Both are drawn in a box of 200 and set at .6
   in the coin's 120 ── */
CU_METALS.chocfoil=['Chocolate in Foil','#E2AC3A','#3A1A14'];CU_LOCK.met.chocfoil='cm-chocfoil';
CU_SHAPES.bitten='Bitten';CU_LOCK.shape.bitten='cs-bitten';
const SQ_BITE='M79.5,5.8C75.6,14.4 81,24 90,24.6C87.6,34.2 94.8,41.4 103.2,39C104.4,46.8 110.4,50.4 117.2,49.5C120.3,70.8 110.4,94.8 90,109.2C66,123.6 34.8,120 16.2,97.8C-1.8,74.4 0,42 21,18C37.2,1.8 58.8,-.9 79.5,5.8Z',SQ_EDGE='M132.5,9.7C126,24 135,40 150,41C146,57 158,69 172,65C174,78 184,84 195.4,82.5';
cuShapePath=(f=>function(sh){return sh==='bitten'?SQ_BITE:f.apply(this,arguments);})(cuShapePath);
/* the foil and the chocolate, before anything is struck on it */
const sqFoil=()=>SQK.keep('sqfoil',()=>{
  const {q,ln,P,C,rnd}=SQK,r=rnd(9),at=(a,m)=>`${q(100+m*Math.cos(a))},${q(100+m*Math.sin(a))}`,n=44,tear='M'+Array.from({length:n},(_,i)=>at(i/n*6.283,77+(i%2?-7:3)+(r()-.5)*8)).join('L')+'Z';let a1='',a2='';
  for(let i=0;i<74;i++){const a=i/74*6.283+r()*.05,d=`M${at(a,100)}L${at(a+(r()-.5)*.07,81+r()*7)}`;if(i%2)a1+=d;else a2+=d;}
  return [ln(a1,'#fff6cf',1.7,'opacity=".9"')+ln(a2,'#8a5510',1.5,'opacity=".75"'),tear,ln(tear,'#fff3c0',1.5,'transform="translate(100 100) scale(1.024) translate(-100 -100)" opacity=".95"')+C(100,100,66,'none','stroke="#2c120d" stroke-width="1.7" opacity=".75"')+C(100,101.3,66,'none','stroke="#a26a50" stroke-width="1" opacity=".8"')];});
cuCoinBase=(f=>function(id,n,c,o){
  const B=f.apply(this,arguments),ch=c.coin.met==='chocfoil',bi=c.coin.shape==='bitten';if(!ch&&!bi)return B;
  const {P,ln,rg}=SQK,sp=cuShapePath(c.coin.shape,c.coin.sides);let {defs,disc,deep,dev,inner}=B;
  if(bi)defs+=`<clipPath id="${id}sq"><path d="${sp}"/></clipPath>`;
  if(ch){
    const [cr,tear,lit]=sqFoil(),cl=(k,t)=>`<clipPath id="${id}${k}"><path d="${sp}" clip-rule="evenodd"${t||''}/></clipPath>`;
    defs+=rg(id+'ch',[[0,'#7e4632'],[.6,'#5b2f22'],[1,'#3a1a14']],.38,.32,.8)+cl('f1')+cl('f2',' transform="translate(60 60) scale(.9) translate(-60 -60)"');
    disc=disc.replace(/<circle cx="60" cy="60" r="[\d.]+" fill="none"[^>]*>/g,'')+`<g clip-path="url(#${id}f1)"><g transform="scale(.6)">${cr}</g><g clip-path="url(#${id}f2)"><g transform="scale(.6)">${P(tear,'#5f3608','opacity=".55" transform="translate(1.5 2.5)"')+P(tear,`url(#${id}ch)`,'stroke="#7a4a10" stroke-width="1.3" stroke-linejoin="round"')+lit}</g></g></g>`;
    deep='#eebf9c';dev='#c78f70';inner='#5b2f22';
  }
  /* what lies over the bite is bitten off with it, so it is cut when the coin is whole (sqBitten) */
  return {...B,defs,disc:disc+(bi?`<!--bite ${id} ${ch?1:0} ${B.outer}-->`:''),deep,dev,inner};
})(cuCoinBase);
const sqBitten=h=>typeof h!=='string'?h:h.replace(/<!--bite (\w+) (\d) (#\w+)-->([\s\S]*)<\/svg>\s*$/,(m,id,ch,col,body)=>{const {ln,P,st}=SQK,e=(c,w,x)=>ln(SQ_EDGE,c,w,x);
  return `<g clip-path="url(#${id}sq)">${body}<g transform="scale(.6)">${ch==='1'?e('#2c120d',15)+e('#7a4430',11.5)+e('#9a5e44',3,'transform="translate(-3.5 3.5)"'):e(cuMix(col,'#000000',.6),9)+e(cuMix(col,'#ffffff',.55),6)+e(col,3)}</g></g>`
    +(ch==='1'?`<g transform="scale(.6)">${P([[176,26,4],[188,44,2.6],[166,12,2.2],[196,58,1.7]].map(([x,y,r])=>`M${x-r},${y}l${SQK.q(r*.8)},${-r}l${SQK.q(r*1.2)},${SQK.q(r*.8)}l${SQK.q(-r*.7)},${SQK.q(r*1.2)}Z`).join(''),'#5b2f22',st(1,'#2c120d'))}</g>`:'')+'</svg>';});
cuCoinSVG0=(f=>function(){return sqBitten(f.apply(this,arguments));})(cuCoinSVG0);
cuCoinBackSVG0=(f=>function(){return sqBitten(f.apply(this,arguments));})(cuCoinBackSVG0);

/* the poster's look and shape were read before this look was known: the device's choice, again */
try{const m=/^dish\/([a-z]+)(?:\/([a-z]+))?$/.exec(localStorage.getItem('statehood.poster')||'');if(m&&PST_SHAPES[m[1]]){PST.look='dish';PST.shape=m[1];if(m[2]&&PST_SIZES[m[2]])PST.size=m[2];}}catch(e){}
/* what of the pack the nation wears */
function shopSqWorn(n,c){let k={};try{k=cuOf(n);}catch(e){}const N=k.note||{},K=k.coin||{},f=n.flag||{},a=c.a||{},d=n.ofc&&n.ofc.d||{},mine=v=>typeof v==='string'&&/^(._)?sq/.test(v);
  return [...new Set([a.s==='platter'?'sh-platter':'',a.c==='c-headcook'||a.c2==='c-headcook'?'c-headcook':'',f.e==='e-cloche'?'e-cloche':'',f.p==='placeset'?'fp-placeset':'',N.pat==='pretzel'?'cn-pretzel':'',K.met==='chocfoil'?'cm-chocfoil':'',K.shape==='bitten'?'cs-bitten':'',
    (CTG_MC[safeColor(n.mapc,'')]||[])[0]||'',[d.f,d.wp,d.wc,...(Array.isArray(d.p)?d.p.map(q=>q&&q[0]):[])].some(mine)?'of-kitchen':'',n.anth&&n.anth.st==='tablemusic'?'an-tablemusic':'',
    ...Object.values(c),...shopPtWorn(n)].filter(id=>SHOP_IDS.banqpack.includes(id)))];}
/* the browser check's window into the pack (test/state-banquet.mjs sets EDICTUM_PROBE before the page loads) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.sq={kit:SQK,well:SQ_PLATI,arms:a=>czArmsSVG(a),flag:f=>flagSVG(f,''),framed:(fr,h)=>czFramed(fr,h),pat:(p,s)=>czPatSVG(p,s),pin:(id,n)=>pnSVG(id,n),stamp:(id,n)=>czStampArt(id,n),
  land:(n,o)=>ctgLandSVG(n,o),card:(n,cd)=>shopCardMini(n,cd),hero:(n,o)=>hero(shopPv(n,o)),wax:(n,ls)=>dmWaxN(n,ls),post:(n,lm,t)=>dmStampN(n,lm,t),sign:(n,lg)=>dmSignN(n,lg),poster:n=>sqPosterMini(n),render:(sh,big)=>pstRender('dish',sh,!!big),
  pass:(s,t)=>ppStampBody(s,t,'sqpv'+(++czSeq),false),page:(n,d)=>ppObsSVG(shopPv(n,{ins:'in-sayno'}),d||ppDesign(n)),note:n=>cuNoteSVG(n,shopCbCur(n,{pat:'pretzel'},{}),{cls:'sq-note-n',label:'Pretzel Guilloche'}),
  coin:(n,k,back)=>(back?cuCoinBackSVG:cuCoinSVG)(n,shopCbCur(n,{},k),{label:'A coin of the State Banquet Pack'}),med:(n,look)=>cvMed({seed:ptLeadSeed(n),look,cls:'cv-med-l'}),letter:(n,x,lm)=>shopEmbLetter(n,'lp-i-fare','ls-sq-tart','lg-sq-crumbs',lm===''?'':'lm-trolley',x),
  piece:(id,n,big)=>shpPiece(id,n,'banqpack',big),drawer:(n,t)=>shpPackView('banqpack',n,t),worn:n=>shopSqWorn(n,cz(n)),shop:()=>SHOP,enumShop:()=>{shopEnum();czVer++;},ids:()=>SHOP_IDS.banqpack.slice(),art:sqArt,url:pkUrl,crust:sqCrust,
  names:()=>({sh:CZ_SHIELDS.platter,ch:CZ_CHB.headcook,pat:PATTERNS.placeset&&PATTERNS.placeset[0],cu:CU_PATS.pretzel,met:CU_METALS.chocfoil&&CU_METALS.chocfoil[0],shape:CU_SHAPES.bitten,emb:EMBLEMS['e-cloche'],w45:PT_ROW_BY.w[2][45],x35:PT_ROW_BY.x[2][35],look:PST_LOOKS.dish&&PST_LOOKS.dish.n})};}catch(e){}
