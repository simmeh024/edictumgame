/* ───────── A colour for each menu group (13 December 2026) ─────────
   Once the menu was dressed (2026-12-13-nav-dress.js), the owner asked for a way to colour each of its groups:
   one colour per group, with a preview. Settings › Navigation gains a card, Group colours. Each group has a row of
   colours. Usual is the group's own tint from the dress, and 14 more come in a light and a dark shade, so each one
   reads on either theme (css/2026-12-13-nav-group-colours.css). Beside the rows, a small menu shows the groups as
   they will look. Pointing at a colour, or moving to it with the keys, tries it there, on the row and in the side
   bar, before anything is kept. A click keeps it, and so do Enter, Space and the arrows, as in any set of radio
   buttons. The side bar, the icon rail and the phone's All pages sheet all follow, through npTintMap.
   Custom, below Usual, takes any colour (the owner asked for a colour picker too): it opens the browser's own colour
   picker, whose colour is tried while it moves and kept when the picker is closed on a new one. One picked colour
   serves both themes, so it is darkened on the light theme or lightened on the dark one just as far as it takes
   to read (oklch, keeping its hue and strength), and a browser without relative colours shows it as picked. The
   picked colour reaches the menu through one small style rule a group (#ngc-css, .nvc-u-<group>).
   The choice is saved with the nation as n.nav.c, 'group:colour,…'. It is a string, like n.nav.o, so a save
   replayed after a conflict sets it whole; a picked colour is written #rrggbb. navNorm keeps only sound group keys
   and known or #rrggbb colours (nothing else can reach the style rule), navPack drops
   a group's colour when the group goes, and Reset navigation clears them all. An observer (OBS) sees the usual
   colours, as it sees the usual menu. */
const NGC_PAL=[['wine','Wine'],['rose','Rose'],['rust','Rust'],['ochre','Ochre'],['gold','Gold'],['moss','Moss'],['green','Green'],
  ['teal','Teal'],['blue','Blue'],['indigo','Indigo'],['plum','Plum'],['violet','Violet'],['slate','Slate'],['grey','Grey']];
const NGC_SET=new Set(NGC_PAL.map(x=>x[0])),NGC_LAB=Object.fromEntries(NGC_PAL);
/* the names of the usual tints: nvt-<group> for the game's own groups, nvt-c0…c5 for the player's own */
const NGC_USUAL={nation:'Wine',land:'Moss',abroad:'Blue',news:'Ochre',coll:'Plum',other:'Slate',opts:'Grey'};
const NGC_CN=['Wine','Moss','Blue','Ochre','Plum','Slate'];
const NGC_TRY={k:'',col:'',pick:false},NGC_PICK={k:''},NGC_CSS={v:null};
const NGC_HEX=/^#[0-9a-f]{6}$/,ngcOk=c=>NGC_SET.has(c)||NGC_HEX.test(c);
/* the class that colours a group: its usual tint, a colour of the palette, or its picked colour */
const ngcCls=(k,c,dc)=>!c?dc:NGC_HEX.test(c)?'nvc-u-'+k:'nvc-'+c;

function ngcParse(s){
  if(typeof s!=='string'||!s||s.length>400)return null;const o=Object.create(null);let n=0;
  for(const part of s.split(',')){if(n>=NAV_GMAX)break;const i=part.indexOf(':'),k=part.slice(0,i),c=part.slice(i+1).toLowerCase();
    if(i<1||!NAV_KEY.test(k)||!ngcOk(c)||k in o)continue;o[k]=c;n++;}
  return n?o:null;
}
const ngcStr=o=>Object.keys(o).map(k=>k+':'+o[k]).join(',');
navNorm=(f=>function(d){
  const p=f.apply(this,arguments),c=d&&typeof d==='object'&&!Array.isArray(d)?ngcParse(d.c):null;
  if(!c)return p;const q=p||{};q.c=ngcStr(c);return q;
})(navNorm);
/* navPrefs keeps what it read for as long as n.nav is the same object, so the colours join it once */
navPrefs=(f=>function(n){
  const p=f.apply(this,arguments);if(!p||'c' in p)return p;
  if(n===undefined)n=S.nation;p.c=n&&n.nav?ngcParse(n.nav.c):null;return p;
})(navPrefs);
function ngcOf(){const P=navPrefs();return P&&P.c||null;}
/* the usual tint of every group, as npTintMap gives it: by key for the game's groups, by place for the player's */
function ngcDefs(){const d=Object.create(null);let i=0;for(const g of navGroups()){d[g.k]=NPT_KEYS.has(g.k)?'nvt-'+g.k:'nvt-c'+(i%6);i++;}return d;}
const ngcDefName=cls=>{const m=/^nvt-c(\d)$/.exec(cls);return m?NGC_CN[+m[1]]:NGC_USUAL[cls.slice(4)]||'Grey';};
/* the picked colours, one rule a group; the keys and colours are checked again, as they go into a style sheet */
function ngcSheet(C){
  const css=C?Object.keys(C).filter(k=>NAV_KEY.test(k)&&NGC_HEX.test(C[k])).map(k=>`.nvc-u-${k}{--npc-u:${C[k]}}`).join(''):'';
  if(NGC_CSS.v===css)return;NGC_CSS.v=css;let el=document.getElementById('ngc-css');
  if(!el){if(!css)return;el=document.createElement('style');el.id='ngc-css';document.head.appendChild(el);}
  el.textContent=css;
}
npTintMap=(f=>function(){
  const m=f.apply(this,arguments),C=ngcOf();ngcSheet(C);if(!C)return m;
  for(const g of navGroups()){const c=C[g.k];if(c)for(const [v] of g.items)m[v]=ngcCls(g.k,c,m[v]);}
  return m;
})(npTintMap);

/* the Navigation tab's model carries the colours too (M.c, group key → colour) */
navModel=(f=>function(){const M=f.apply(this,arguments),P=navPrefs();M.c=Object.assign(Object.create(null),P&&P.c||{});return M;})(navModel);
navPack=(f=>function(M){
  const p=f.apply(this,arguments);if(!M||!M.c)return p;
  const ks=new Set(M.g.map(g=>g.k)),o=Object.create(null);for(const k in M.c)if(ks.has(k)&&ngcOk(M.c[k]))o[k]=M.c[k];
  return Object.keys(o).length?navNorm({...(p||{}),c:ngcStr(o)}):p;
})(navPack);
navPreset=(f=>function(M,k){const r=f.apply(this,arguments);if(k==='def')M.c=Object.create(null);return r;})(navPreset);
navSub=(f=>function(){const t=f.apply(this,arguments);if(!ngcOf())return t;return t==='The usual menu'?'Your own colours':t+' · your own colours';})(navSub);

function ngcCard(M){
  const C=M.c||{},D=ngcDefs();ngcSheet(C);
  const def=(k,gi)=>D[k]||'nvt-c'+(gi%6);
  const rows=M.g.map((g,gi)=>{
    const cur=C[g.k]||'',dc=def(g.k,gi),own=NGC_HEX.test(cur),shown=g.v.filter(v=>!M.x.has(v)),L=esc(g.l);
    const opt=(c,l,cls)=>{const on=cur===c;
      return `<button type="button" role="radio" class="ngc-o${c?'':' ngc-u'}" id="nv-col-${g.k}-${c||'usual'}" data-act="nv-col" data-g="${g.k}" data-c="${c}" aria-checked="${on}" tabindex="${on?0:-1}" aria-label="${l}" title="${l}"><i class="ngc-dot ${cls}" aria-hidden="true"></i>${c?'':'<span aria-hidden="true">Usual</span>'}</button>`;};
    const pick=`<button type="button" role="radio" class="ngc-o ngc-own" id="nv-col-${g.k}-own" data-act="nv-col-own" data-g="${g.k}" aria-checked="${own}" tabindex="${own?0:-1}" aria-haspopup="dialog" aria-label="Custom colour${own?' '+cur:''}" title="${own?'Custom colour '+cur+'. Choose another':'Choose any colour'}"><i class="ngc-dot ${own?'nvc-u-'+g.k:'ngc-rainbow'}" aria-hidden="true"></i><span aria-hidden="true">Custom</span></button>`;
    return `<div class="ngc-r" data-g="${g.k}" data-pages="${shown.join(',')}"><div class="ngc-h"><span class="ngc-ics ${ngcCls(g.k,cur,dc)}" data-ngc-g="${g.k}" aria-hidden="true">${shown.slice(0,3).map(v=>`<span class="ngc-ic">${navIcon(v)}</span>`).join('')}</span>`
      +`<span class="ngc-n" id="ngc-n-${g.k}">${L}</span><span class="ngc-now">${own?'Custom':cur?NGC_LAB[cur]:'Usual'}</span></div>`
      +`<div class="ngc-sw" role="radiogroup" aria-labelledby="ngc-n-${g.k}">${opt('','Usual ('+ngcDefName(dc)+')',dc)}${NGC_PAL.map(([c,l])=>opt(c,l,'nvc-'+c)).join('')}${pick}</div></div>`;}).join('');
  const prev=M.g.map((g,gi)=>{const vs=g.v.filter(v=>!M.x.has(v));if(!vs.length)return '';
    return `<div class="ngc-pg ${ngcCls(g.k,C[g.k]||'',def(g.k,gi))}" data-ngc-g="${g.k}">${M.h?`<p class="ngc-ph">${esc(g.l)}</p>`:''}`
      +vs.slice(0,3).map(v=>`<span class="ngc-pi"><span class="ngc-ic">${navIcon(v)}</span><span class="ngc-pl">${esc(M.lab[v])}</span></span>`).join('')
      +(vs.length>3?`<span class="ngc-more">+ ${vs.length-3} more</span>`:'')+`</div>`;}).join('');
  const any=Object.keys(C).length;
  return `<section class="sg-card" id="set-nav-colours"><h3 class="sg-ch">Group colours</h3><p class="hint fs-hint">One colour for the icons of each group. Point at a colour to try it in the preview and the menu, and click to keep it. Usual is the group’s own colour, and Custom takes any colour you like.</p>
    <div class="ngc"><div class="ngc-rows">${rows}</div><figure class="ngc-prev"><figcaption class="ngc-cap">Preview</figcaption><div class="ngc-menu" aria-hidden="true">${prev}</div></figure></div>
    <p class="ngc-foot"><button type="button" class="btn ghost small" id="nv-col-reset" data-act="nv-col-reset"${any?'':' disabled'}>Usual colours for every group</button></p></section>`;
}
navSettings=(f=>function(){
  const h=f.apply(this,arguments),M=navModel();let card='';try{card=ngcCard(M);}catch(e){return h;}
  const at=h.indexOf('<section class="sg-card" id="set-nav-tabs">');
  return (at<0?h+card:h.slice(0,at)+card+h.slice(at)).replace(', and the usual tab bar.',', the usual tab bar and the usual colours.');
})(navSettings);

function ngcPick(k,c,focus){
  navEdit(M=>{if(!M.g.some(g=>g.k===k)||(c&&!ngcOk(c)))return false;M.c=M.c||Object.create(null);
    if((M.c[k]||'')===c)return false;if(c)M.c[k]=c;else delete M.c[k];},
    focus,M=>{const g=M.g.find(x=>x.k===k);return `${g?g.l:'The group'}: ${!c?'its usual colour':NGC_HEX.test(c)?'custom colour '+c:NGC_LAB[c]}.`;});
}
/* trying a colour: the row's icons, the preview and the side bar's pages take it at once, and give it back. A
   redraw (a tick, a save) draws them anew, so navAfter puts a colour being tried back on */
function ngcTryCol(k,col,pick){ngcUntry();if(!k||!col)return;NGC_TRY.k=k;NGC_TRY.col=col;NGC_TRY.pick=!!pick;ngcPaint();}
function ngcPaint(){
  const k=NGC_TRY.k,col=NGC_TRY.col;if(!k||!col)return;const ek=CSS.escape(k),r=document.querySelector(`.ngc-r[data-g="${ek}"]`);
  const els=[...document.querySelectorAll(`[data-ngc-g="${ek}"]`)];
  for(const v of (r&&r.dataset.pages||'').split(','))if(v)for(const b of document.querySelectorAll(`:is(.side,.side-index) nav.nav .nav-btn[data-v="${CSS.escape(v)}"]`))els.push(b);
  for(const el of els){el.style.setProperty('--nvt',col);el.classList.add('ngc-trying');}
}
function ngcUntry(){if(!NGC_TRY.k)return;NGC_TRY.k='';NGC_TRY.col='';NGC_TRY.pick=false;for(const el of document.querySelectorAll('.ngc-trying')){el.style.removeProperty('--nvt');el.classList.remove('ngc-trying');}}
function ngcTry(btn){
  const r=btn&&btn.closest('.ngc-r'),dot=btn&&btn.querySelector('.ngc-dot');if(!r||!dot||dot.classList.contains('ngc-rainbow')){ngcUntry();return;}
  ngcTryCol(r.dataset.g,getComputedStyle(dot).getPropertyValue('--nvt').trim());
}
navAfter=(f=>function(){const r=f.apply(this,arguments);try{if(NGC_TRY.k)ngcPaint();}catch(e){}return r;})(navAfter);
/* a picked colour as the menu will show it: darkened or lightened for the theme (css), read off a probe */
function ngcShade(hex){
  const i=document.createElement('i');i.className='nvc-u-probe';i.style.setProperty('--npc-u',hex);i.style.color='var(--nvt)';
  document.body.appendChild(i);const c=getComputedStyle(i).color;i.remove();return c;
}
/* any CSS colour as #rrggbb, for the picker to start from: a canvas pixel reads oklch as well as rgb */
function ngcHex(col){
  try{const cv=document.createElement('canvas');cv.width=cv.height=1;const x=cv.getContext('2d');x.fillStyle='#808080';x.fillStyle=col;x.fillRect(0,0,1,1);
    const d=x.getImageData(0,0,1,1).data;return '#'+[d[0],d[1],d[2]].map(n=>n.toString(16).padStart(2,'0')).join('');}catch(e){return '';}
}
/* the browser's colour picker: one input kept outside what render() draws, so a redraw while it is open cannot
   take it away; it is put where Custom is, so the picker opens there */
function ngcPicker(){
  let i=document.getElementById('ngc-picker');if(i)return i;
  i=document.createElement('input');i.type='color';i.id='ngc-picker';i.className='ngc-picker';i.tabIndex=-1;i.setAttribute('aria-hidden','true');
  i.addEventListener('input',()=>{if(NGC_PICK.k&&NGC_HEX.test(i.value))ngcTryCol(NGC_PICK.k,ngcShade(i.value),true);});
  i.addEventListener('change',()=>{const k=NGC_PICK.k,v=String(i.value||'').toLowerCase();NGC_PICK.k='';ngcUntry();if(k&&NGC_HEX.test(v))ngcPick(k,v,'nv-col-'+k+'-own');});
  document.body.appendChild(i);return i;
}
function ngcOpen(btn){
  const k=btn.dataset.g,i=ngcPicker(),b=btn.getBoundingClientRect(),C=ngcOf()||{},ics=btn.closest('.ngc-r')&&btn.closest('.ngc-r').querySelector('.ngc-ics');
  i.style.left=Math.round(b.left)+'px';i.style.top=Math.round(b.bottom)+'px';
  i.value=NGC_HEX.test(C[k]||'')?C[k]:(ics&&ngcHex(getComputedStyle(ics).color))||'#808080';NGC_PICK.k=k;
  try{if(typeof i.showPicker==='function')i.showPicker();else i.click();}catch(e){try{i.click();}catch(x){}}
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act="nv-col"],[data-act="nv-col-own"],[data-act="nv-col-reset"]');if(!el||!S.nation)return;
  const a=el.dataset.act;
  if(a==='nv-col-reset'){const f=document.querySelector('#set-nav-colours .ngc-u');navEdit(M=>{if(!M.c||!Object.keys(M.c).length)return false;M.c=Object.create(null);},f&&f.id,'Every group back to its usual colour.');}
  else if(a==='nv-col-own')ngcOpen(el);
  else{ngcUntry();ngcPick(el.dataset.g,el.dataset.c||'',el.id);}
});
/* the arrows choose, as in any set of radio buttons; on Custom they stop, and Enter or Space opens the picker */
document.addEventListener('keydown',e=>{
  const el=e.target;if(!el||!el.classList||!el.classList.contains('ngc-o'))return;
  const all=[...el.parentNode.querySelectorAll('.ngc-o')],i=all.indexOf(el);let j=-1;
  if(e.key==='ArrowRight'||e.key==='ArrowDown')j=(i+1)%all.length;else if(e.key==='ArrowLeft'||e.key==='ArrowUp')j=(i-1+all.length)%all.length;
  else if(e.key==='Home')j=0;else if(e.key==='End')j=all.length-1;else return;
  e.preventDefault();const t=all[j];ngcUntry();
  if(t.classList.contains('ngc-own'))try{t.focus();}catch(x){}else ngcPick(t.dataset.g,t.dataset.c||'',t.id);
});
document.addEventListener('pointerover',e=>{const b=e.target.closest&&e.target.closest('.ngc-o');if(b)ngcTry(b);});
document.addEventListener('pointerout',e=>{const b=e.target.closest&&e.target.closest('.ngc-o');if(b&&!NGC_TRY.pick&&!(e.relatedTarget&&b.contains(e.relatedTarget)))ngcUntry();});
document.addEventListener('focusin',e=>{const b=e.target&&e.target.closest&&e.target.closest('.ngc-o');if(b&&!NGC_TRY.pick)ngcTry(b);});
document.addEventListener('focusout',e=>{const b=e.target&&e.target.closest&&e.target.closest('.ngc-o');if(b&&!NGC_TRY.pick)ngcUntry();});
/* a picker closed without a new colour sends nothing: the next touch, click or key gives the colour back */
for(const ev of ['pointerdown','keydown'])document.addEventListener(ev,e=>{if(NGC_TRY.pick&&!(e.target&&e.target.id==='ngc-picker')){NGC_PICK.k='';ngcUntry();}},true);

/* Settings: kept with the nation on every device, and found by the search */
SG_SCOPE['set-nav-colours']='nat';
SG_WORDS['set-nav-colours']='colour color colours colors tint menu groups icons side bar sidebar';
UX_SETTINGS.push({v:'focus:set-nav-colours',l:'Menu group colours',g:'Settings',words:'colour color colours colors tint menu groups icons side bar sidebar navigation',view:'settings',target:'#set-nav-colours'});
for(const [k,v] of Object.entries({'Group colours':'Couleurs des groupes','Preview':'Aperçu','Usual':'Habituelle','Usual colours for every group':'Couleurs habituelles pour tous les groupes','Custom':'Au choix','Menu group colours':'Couleurs des groupes du menu',
  'One colour for the icons of each group. Point at a colour to try it in the preview and the menu, and click to keep it. Usual is the group’s own colour, and Custom takes any colour you like.':'Une couleur pour les icônes de chaque groupe. Survolez une couleur pour l’essayer dans l’aperçu et le menu, puis cliquez pour la garder. Habituelle est la couleur propre au groupe, et Au choix prend la couleur que vous voulez.',
  'Every group back to its usual colour.':'Chaque groupe retrouve sa couleur habituelle.','Your own colours':'Vos propres couleurs',
  'Wine':'Bordeaux','Rust':'Rouille','Ochre':'Ocre','Gold':'Or','Moss':'Mousse','Green':'Vert','Teal':'Sarcelle','Blue':'Bleu','Plum':'Prune','Slate':'Ardoise','Grey':'Gris'}))if(!(k in FR_UI))FR_UI[k]=v;
